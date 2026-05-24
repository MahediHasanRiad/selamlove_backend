import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class GetVisibilityController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const profile = await prisma.profile.findUnique({
      where: { userId: req.user.id },
      select: { visibilityMode: true },
    });

    return ResponseHandler.success(res, {
      message: 'Account visibility fetched',
      data: {
        visibilityMode: profile?.visibilityMode ?? 'EVERYONE',
      },
    });
  }
}
