import { catchAsync } from '@global/decorators/catch-async';
import { BadRequestError, NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class UnblockUserController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
    if (!userId) throw new BadRequestError('User ID is required');

    const block = await prisma.report.findFirst({
      where: { reporterId: req.user.id, reportedId: userId, type: 'BLOCK' },
    });

    if (!block) throw new NotFoundError('Block record not found');

    await prisma.report.delete({ where: { id: block.id } });

    return ResponseHandler.deleted(res, { message: 'User unblocked successfully' });
  }
}
