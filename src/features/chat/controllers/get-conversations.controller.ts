import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import { chatCache } from '@service/redis/chat.cache';
import type { Request, Response } from 'express';

export class GetConversationsController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const page = Math.max(1, Number(req.query['page'] ?? 1));
    const limit = Math.min(Number(req.query['limit'] ?? 20), 50);

    // Try cache first; fall through to DB on miss
    const cached = await chatCache.getConversations(req.user.id);

    if (cached.length > 0) {
      return ResponseHandler.success(res, {
        message: 'Conversations fetched successfully',
        data: { conversations: cached, source: 'cache' },
      });
    }

    const { matches, total } = await matchService.getMatches(req.user.id, page, limit);

    return ResponseHandler.success(res, {
      message: 'Conversations fetched successfully',
      data: { conversations: matches },
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }
}
