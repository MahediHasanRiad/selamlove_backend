import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import type { Request, Response } from 'express';

export class GetMatchDetailController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const matchId = req.params['matchId'] as string;
    const match = await matchService.getMatchDetail(matchId, req.user.id);

    if (!match) throw new NotFoundError('Match not found');

    return ResponseHandler.success(res, {
      message: 'Match fetched successfully',
      data: { match },
    });
  }
}
