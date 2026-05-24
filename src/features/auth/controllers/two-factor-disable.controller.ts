import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import type { Request, Response } from 'express';

export class TwoFactorDisableController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: { twoFactorEnabled: false, twoFactorMethod: null },
    });

    return ResponseHandler.success(res, { message: 'Two-factor authentication disabled' });
  }
}
