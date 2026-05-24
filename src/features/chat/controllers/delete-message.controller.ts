import { catchAsync } from '@global/decorators/catch-async';
import {
  BadRequestError,
  ForbiddenError,
  NotAuthorizedError,
  NotFoundError,
} from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import { chatService } from '@service/db/chat.service';
import { chatCache } from '@service/redis/chat.cache';
import chatQueue from '@service/queues/chat.queue';
import type { Request, Response } from 'express';

export class DeleteMessageController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const matchId = req.params['matchId'] as string;
    const messageId = req.params['messageId'] as string;

    if (!matchId || !messageId) throw new BadRequestError('matchId and messageId are required');

    const isMember = await matchService.isParticipant(matchId, req.user.id);
    if (!isMember) throw new ForbiddenError('Not authorized for this conversation');

    try {
      await chatService.softDeleteMessage(messageId, req.user.id);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg === 'MESSAGE_NOT_FOUND') throw new NotFoundError('Message not found');
      if (msg === 'NOT_MESSAGE_OWNER')
        throw new ForbiddenError("Cannot delete another user's message");
      throw err;
    }

    // Update cache in background — non-critical
    chatCache.softDeleteMessage(matchId, messageId).catch(() => undefined);
    chatQueue.addDeleteMessageJob({ messageId, requesterId: req.user.id, matchId });

    return ResponseHandler.deleted(res, { message: 'Message deleted successfully' });
  }
}
