import { prisma } from '@config/db';
import type { MessageType } from '@root/generated/prisma';

export interface CreateMessageParams {
  id: string; // pre-generated UUID from socket client or server
  matchId: string;
  senderId: string;
  content: string;
  type?: MessageType;
  mediaUrl?: string;
}

class ChatService {
  async persistMessage(params: CreateMessageParams) {
    return prisma.message.create({
      data: {
        id: params.id,
        matchId: params.matchId,
        senderId: params.senderId,
        content: params.content,
        type: params.type ?? 'TEXT',
        mediaUrl: params.mediaUrl,
      },
      select: {
        id: true,
        matchId: true,
        senderId: true,
        content: true,
        type: true,
        mediaUrl: true,
        isRead: true,
        isDeleted: true,
        createdAt: true,
      },
    });
  }

  async getMessages(matchId: string, cursor?: string, limit = 30) {
    const messages = await prisma.message.findMany({
      where: {
        matchId,
        isDeleted: false,
        ...(cursor && { id: { lt: cursor } }),
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      select: {
        id: true,
        matchId: true,
        senderId: true,
        content: true,
        type: true,
        mediaUrl: true,
        isRead: true,
        readAt: true,
        isDeleted: true,
        createdAt: true,
      },
    });

    const hasMore = messages.length > limit;
    const page = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor = hasMore ? page[page.length - 1].id : null;

    return { messages: page, nextCursor };
  }

  async markRead(matchId: string, readerId: string): Promise<void> {
    await prisma.message.updateMany({
      where: {
        matchId,
        senderId: { not: readerId },
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async softDeleteMessage(messageId: string, requesterId: string): Promise<void> {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      select: { senderId: true },
    });

    if (!message) throw new Error('MESSAGE_NOT_FOUND');
    if (message.senderId !== requesterId) throw new Error('NOT_MESSAGE_OWNER');

    await prisma.message.update({
      where: { id: messageId },
      data: { isDeleted: true, content: '' },
    });
  }
}

export const chatService = new ChatService();
