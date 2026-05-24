import { config } from '@config/config';
import type { Logger } from '@config/logger';
import { chatCache } from '@service/redis/chat.cache';
import jwt from 'jsonwebtoken';
import { matchService } from '@service/db/match.service';
import chatQueue from '@service/queues/chat.queue';
import { presenceCache } from '@socket/presence';
import { prisma } from '@config/db';
import type { Server, Socket } from 'socket.io';
import { randomUUID } from 'crypto';

export let socketIOChatObject: Server;

// ─── Event name constants ─────────────────────────────────────────────────────

const EVENTS = {
  // Client → Server
  JOIN_CONVERSATION: 'join-conversation',
  LEAVE_CONVERSATION: 'leave-conversation',
  SEND_MESSAGE: 'send-message',
  TYPING_START: 'typing-start',
  TYPING_STOP: 'typing-stop',
  MARK_READ: 'mark-read',
  DELETE_MESSAGE: 'delete-message',

  // Server → Client
  NEW_MESSAGE: 'new-message',
  CONVERSATION_UPDATED: 'conversation-updated',
  CONVERSATION_DELETED: 'conversation-deleted',
  USER_TYPING: 'user-typing',
  USER_STOPPED_TYPING: 'user-stopped-typing',
  MESSAGES_READ: 'messages-read',
  MESSAGE_DELETED: 'message-deleted',
  USER_ONLINE: 'user-online',
  USER_OFFLINE: 'user-offline',
  ERROR: 'chat-error',
} as const;

// ─── Payload types ────────────────────────────────────────────────────────────

interface AuthPayload {
  token: string;
}

interface SendMessagePayload {
  matchId: string;
  content: string;
  type?: 'TEXT' | 'IMAGE' | 'GIF' | 'ICEBREAKER';
  mediaUrl?: string;
}

interface TypingPayload {
  matchId: string;
}

interface MarkReadPayload {
  matchId: string;
}

interface DeleteMessagePayload {
  matchId: string;
  messageId: string;
}

// ─── Authenticated socket extension ──────────────────────────────────────────

interface AuthenticatedSocket extends Socket {
  userId: string;
}

export class SocketIOChatHandler {
  private io: Server;
  private readonly log: Logger;

  constructor(io: Server) {
    this.io = io;
    socketIOChatObject = io;
    this.log = config.logger;
  }

  public listen(): void {
    // ── JWT authentication middleware ─────────────────────────────────────────
    this.io.use(async (socket, next) => {
      try {
        const raw =
          (socket.handshake.auth as AuthPayload | undefined)?.token ??
          (socket.handshake.headers?.authorization ?? '').replace('Bearer ', '');

        if (!raw) {
          return next(new Error('UNAUTHORIZED: no token provided'));
        }

        const payload = jwt.verify(raw, config.JWT_ACCESS_SECRET, {
          issuer: 'selamlove',
          audience: 'selamlove-app',
        }) as jwt.JwtPayload;

        if (!payload?.sub) {
          return next(new Error('UNAUTHORIZED: invalid token'));
        }

        (socket as AuthenticatedSocket).userId = payload.sub;
        next();
      } catch {
        next(new Error('UNAUTHORIZED: token verification failed'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const authSocket = socket as AuthenticatedSocket;
      this.onConnect(authSocket);

      authSocket.on(EVENTS.JOIN_CONVERSATION, (matchId: string) =>
        this.onJoinConversation(authSocket, matchId),
      );

      authSocket.on(EVENTS.LEAVE_CONVERSATION, (matchId: string) => {
        authSocket.leave(matchId);
        this.log.info(`[Socket] ${authSocket.userId} left room ${matchId}`);
      });

      authSocket.on(EVENTS.SEND_MESSAGE, (payload: SendMessagePayload) =>
        this.onSendMessage(authSocket, payload),
      );

      authSocket.on(EVENTS.TYPING_START, (payload: TypingPayload) =>
        this.onTypingStart(authSocket, payload),
      );

      authSocket.on(EVENTS.TYPING_STOP, (payload: TypingPayload) =>
        this.onTypingStop(authSocket, payload),
      );

      authSocket.on(EVENTS.MARK_READ, (payload: MarkReadPayload) =>
        this.onMarkRead(authSocket, payload),
      );

      authSocket.on(EVENTS.DELETE_MESSAGE, (payload: DeleteMessagePayload) =>
        this.onDeleteMessage(authSocket, payload),
      );

      authSocket.on('disconnect', () => this.onDisconnect(authSocket));

      authSocket.on('error', (err: Error) => {
        this.log.error(`[Socket] error for ${authSocket.userId}: ${err.message}`);
      });
    });
  }

  // ─── Connection / disconnection ───────────────────────────────────────────

  private async onConnect(socket: AuthenticatedSocket): Promise<void> {
    const { userId } = socket;

    socket.join(`user:${userId}`);
    await presenceCache.addSocket(userId, socket.id);
    this.log.info(`[Socket] ${userId} connected (${socket.id})`);

    this.broadcastPresence(userId, true);
    void this.emitMatchesOnlineStatus(socket);
  }

  private async emitMatchesOnlineStatus(socket: AuthenticatedSocket): Promise<void> {
    try {
      const matchUsers = await prisma.matchUser.findMany({
        where: { userId: socket.userId, match: { isActive: true } },
        select: {
          match: {
            select: {
              users: {
                where: { userId: { not: socket.userId } },
                select: { userId: true },
              },
            },
          },
        },
      });

      const partnerIds = matchUsers.flatMap((mu) => mu.match.users.map((u) => u.userId));
      const onlineMap = await presenceCache.isOnlineBatch(partnerIds);
      const users = partnerIds.map((id) => ({ userId: id, isOnline: onlineMap[id] ?? false }));

      socket.emit('matches-online-status', { users });
    } catch (error) {
      this.log.error(`[Socket] emitMatchesOnlineStatus failed: ${(error as Error).message}`);
    }
  }

  private async onDisconnect(socket: AuthenticatedSocket): Promise<void> {
    const { userId, isOffline } = await presenceCache.removeSocket(socket.id);

    this.log.info(`[Socket] ${socket.id} disconnected (userId=${userId ?? 'unknown'})`);

    if (userId && isOffline) {
      this.broadcastPresence(userId, false);
    }
  }

  // ─── Room management ─────────────────────────────────────────────────────

  private async onJoinConversation(socket: AuthenticatedSocket, matchId: string): Promise<void> {
    if (!matchId || typeof matchId !== 'string') {
      socket.emit(EVENTS.ERROR, { message: 'Invalid matchId' });
      return;
    }

    const isMember = await matchService.isParticipant(matchId, socket.userId);
    if (!isMember) {
      socket.emit(EVENTS.ERROR, { message: 'Not authorized to join this conversation' });
      return;
    }

    socket.join(matchId);
    this.log.info(`[Socket] ${socket.userId} joined room ${matchId}`);
  }

  // ─── Message handling ─────────────────────────────────────────────────────

  private async onSendMessage(
    socket: AuthenticatedSocket,
    payload: SendMessagePayload,
  ): Promise<void> {
    const { matchId, content, type = 'TEXT', mediaUrl } = payload;

    if (!matchId || !content?.trim()) {
      socket.emit(EVENTS.ERROR, { message: 'matchId and content are required' });
      return;
    }

    const isMember = await matchService.isParticipant(matchId, socket.userId);
    if (!isMember) {
      socket.emit(EVENTS.ERROR, { message: 'Not authorized for this conversation' });
      return;
    }

    const messageId = randomUUID();
    const now = new Date().toISOString();

    const cachedMessage = {
      id: messageId,
      matchId,
      senderId: socket.userId,
      content: content.trim(),
      type,
      mediaUrl: mediaUrl ?? null,
      isRead: false,
      isDeleted: false,
      createdAt: now,
    };

    // 1. Cache immediately for low-latency reads
    await chatCache.addMessage(cachedMessage);

    // 2. Emit to all participants in the room (real-time)
    this.io.to(matchId).emit(EVENTS.NEW_MESSAGE, cachedMessage);

    // Update conversation list on all participants' devices
    this.io.to(matchId).emit(EVENTS.CONVERSATION_UPDATED, {
      matchId,
      lastMessage: {
        id: messageId,
        content: content.trim(),
        senderId: socket.userId,
        createdAt: now,
        type,
      },
    });

    // 3. Queue DB persistence (non-blocking)
    chatQueue.addMessageJob({
      id: messageId,
      matchId,
      senderId: socket.userId,
      content: content.trim(),
      type,
      mediaUrl,
    });

    this.log.info(`[Socket] Message ${messageId} sent in room ${matchId}`);
  }

  // ─── Typing indicators ────────────────────────────────────────────────────

  private onTypingStart(socket: AuthenticatedSocket, payload: TypingPayload): void {
    if (!payload?.matchId) return;
    socket.to(payload.matchId).emit(EVENTS.USER_TYPING, {
      userId: socket.userId,
      matchId: payload.matchId,
    });
  }

  private onTypingStop(socket: AuthenticatedSocket, payload: TypingPayload): void {
    if (!payload?.matchId) return;
    socket.to(payload.matchId).emit(EVENTS.USER_STOPPED_TYPING, {
      userId: socket.userId,
      matchId: payload.matchId,
    });
  }

  // ─── Read receipts ────────────────────────────────────────────────────────

  private async onMarkRead(socket: AuthenticatedSocket, payload: MarkReadPayload): Promise<void> {
    const { matchId } = payload;
    if (!matchId) return;

    const isMember = await matchService.isParticipant(matchId, socket.userId);
    if (!isMember) return;

    // Optimistic cache update
    await Promise.all([
      chatCache.markMessagesRead(matchId, socket.userId),
      chatCache.resetUnread(socket.userId, matchId),
    ]);

    // Notify sender(s) that their messages were read
    socket.to(matchId).emit(EVENTS.MESSAGES_READ, {
      matchId,
      readBy: socket.userId,
    });

    // Persist in background
    chatQueue.addMarkReadJob({ matchId, readerId: socket.userId });
  }

  // ─── Delete message ───────────────────────────────────────────────────────

  private async onDeleteMessage(
    socket: AuthenticatedSocket,
    payload: DeleteMessagePayload,
  ): Promise<void> {
    const { matchId, messageId } = payload;
    if (!matchId || !messageId) {
      socket.emit(EVENTS.ERROR, { message: 'matchId and messageId are required' });
      return;
    }

    const isMember = await matchService.isParticipant(matchId, socket.userId);
    if (!isMember) {
      socket.emit(EVENTS.ERROR, { message: 'Not authorized for this conversation' });
      return;
    }

    // Optimistic cache update
    await chatCache.softDeleteMessage(matchId, messageId);

    // Notify all room participants
    this.io.to(matchId).emit(EVENTS.MESSAGE_DELETED, { matchId, messageId });

    // Persist in background
    chatQueue.addDeleteMessageJob({ messageId, requesterId: socket.userId, matchId });
  }

  // ─── Presence broadcasting ────────────────────────────────────────────────

  /**
   * Emits online/offline status to all currently connected sockets that share
   * at least one match room with the target user.
   * This is approximate — for exact precision use match-room broadcasts.
   */
  private broadcastPresence(userId: string, isOnline: boolean): void {
    const event = isOnline ? EVENTS.USER_ONLINE : EVENTS.USER_OFFLINE;
    this.io.emit(event, { userId });
  }
}
