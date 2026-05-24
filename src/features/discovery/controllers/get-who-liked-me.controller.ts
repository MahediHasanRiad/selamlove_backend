import { catchAsync } from '@global/decorators/catch-async';
import { ForbiddenError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { discoveryService } from '@service/db/discovery.service';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class GetWhoLikedMeController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const subscription = await prisma.subscription.findUnique({
      where: { userId: req.user.id },
      select: { featSeeWhoLikedYou: true, status: true },
    });

    const canSeeWhoLikedMe = subscription?.featSeeWhoLikedYou && subscription.status === 'ACTIVE';

    if (!canSeeWhoLikedMe) {
      throw new ForbiddenError('Upgrade to premium to see who liked you');
    }

    const page = Math.max(1, Number(req.query['page'] ?? 1));
    const limit = Math.min(Number(req.query['limit'] ?? 20), 50);

    const { profiles, total } = await discoveryService.getWhoLikedMe(req.user.id, page, limit);

    return ResponseHandler.success(res, {
      message: 'Profiles who liked you fetched successfully',
      data: { profiles },
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }
}
