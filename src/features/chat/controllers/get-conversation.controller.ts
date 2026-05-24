import { catchAsync } from '@global/decorators/catch-async';
import { ForbiddenError, NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { matchService } from '@service/db/match.service';
import type { Request, Response } from 'express';

export class GetConversationController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const matchId = req.params['matchId'] as string;

    const isMember = await matchService.isParticipant(matchId, req.user.id);
    if (!isMember) throw new ForbiddenError('Not authorized to access this conversation');

    const conversation = await matchService.getMatchDetail(matchId, req.user.id);
    if (!conversation) throw new NotFoundError('Conversation not found or no longer active');

    return ResponseHandler.success(res, {
      message: 'Conversation fetched successfully',
      data: { conversation },
    });
  }
}
