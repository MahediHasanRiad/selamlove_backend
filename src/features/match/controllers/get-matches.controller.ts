import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import type { Request, Response } from 'express';

export class GetMatchesController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const page = Math.max(1, Number(req.query['page'] ?? 1));
    const limit = Math.min(Number(req.query['limit'] ?? 20), 50);

    const { matches, total } = await matchService.getMatches(req.user.id, page, limit);

    return ResponseHandler.success(res, {
      message: 'Matches fetched successfully',
      data: { matches },
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }
}
