import { catchAsync } from '@global/decorators/catch-async';
import { ForbiddenError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import { chatCache } from '@service/redis/chat.cache';
import chatQueue from '@service/queues/chat.queue';
import { socketIOChatObject } from '@socket/chat';
import type { Request, Response } from 'express';

export class MarkConversationReadController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;
    const matchId = req.params['matchId'] as string;

    const isMember = await matchService.isParticipant(matchId, userId);
    if (!isMember) throw new ForbiddenError('Not authorized for this conversation');

    // Optimistic cache update
    await Promise.all([
      chatCache.markMessagesRead(matchId, userId),
      chatCache.resetUnread(userId, matchId),
    ]);

    // Persist in background
    chatQueue.addMarkReadJob({ matchId, readerId: userId });

    // Notify other participants in the room
    if (socketIOChatObject) {
      socketIOChatObject.to(matchId).emit('messages-read', { matchId, readBy: userId });
    }

    return ResponseHandler.success(res, { message: 'Conversation marked as read' });
  }
}
