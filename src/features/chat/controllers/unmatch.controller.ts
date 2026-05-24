import { catchAsync } from '@global/decorators/catch-async';
import { ForbiddenError, NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import { chatCache } from '@service/redis/chat.cache';
import { socketIOChatObject } from '@socket/chat';
import type { Request, Response } from 'express';

export class UnmatchController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;
    const matchId = req.params['matchId'] as string;

    const isMember = await matchService.isParticipant(matchId, userId);
    if (!isMember) throw new ForbiddenError('Not authorized for this conversation');

    try {
      await matchService.unmatch(matchId, userId);
    } catch (err) {
      if ((err as Error).message === 'MATCH_NOT_FOUND') throw new NotFoundError('Match not found');
      throw err;
    }

    // Clear conversation from cache
    chatCache.deleteConversation(userId, matchId).catch(() => undefined);

    // Notify both participants so they remove the conversation from their UI
    if (socketIOChatObject) {
      socketIOChatObject.to(matchId).emit('conversation-deleted', { matchId });
    }

    return ResponseHandler.success(res, { message: 'Unmatched successfully' });
  }
}
