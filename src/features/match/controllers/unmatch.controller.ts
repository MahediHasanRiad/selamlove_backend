import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import type { Request, Response } from 'express';

export class UnmatchController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const matchId = req.params['matchId'] as string;

    try {
      await matchService.unmatch(matchId, req.user.id);
    } catch (err) {
      if ((err as Error).message === 'MATCH_NOT_FOUND') {
        throw new NotFoundError('Match not found or you are not a participant');
      }
      throw err;
    }

    return ResponseHandler.deleted(res, { message: 'Unmatched successfully' });
  }
}
