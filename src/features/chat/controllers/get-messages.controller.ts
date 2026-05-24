import { catchAsync } from '@global/decorators/catch-async';
import { ForbiddenError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import { chatService } from '@service/db/chat.service';
import { chatCache } from '@service/redis/chat.cache';
import type { Request, Response } from 'express';

export class GetMessagesController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const matchId = req.params['matchId'] as string;
    const cursor = typeof req.query['cursor'] === 'string' ? req.query['cursor'] : undefined;
    const limit = Math.min(Number(req.query['limit'] ?? 30), 100);
    const page = Math.max(1, Number(req.query['page'] ?? 1));

    const isMember = await matchService.isParticipant(matchId, req.user.id);
    if (!isMember) throw new ForbiddenError('Not authorized to access this conversation');

    // For first page with no cursor, try cache
    if (!cursor && page === 1) {
      const cached = await chatCache.getMessages(matchId, 1, limit);
      if (cached.length > 0) {
        return ResponseHandler.success(res, {
          message: 'Messages fetched successfully',
          data: { messages: cached, nextCursor: null, source: 'cache' },
        });
      }
    }

    const { messages, nextCursor } = await chatService.getMessages(matchId, cursor, limit);

    return ResponseHandler.success(res, {
      message: 'Messages fetched successfully',
      data: { messages, nextCursor },
    });
  }
}
