import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import type { Request, Response } from 'express';
import { fcmTokenSchema } from '../schemas/social.schema';
import { requestMeta } from './auth-common';

export class UpdateFcmController {
  @catchAsync()
  @zodValidation(fcmTokenSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const { deviceId } = requestMeta(req);

    await prisma.user.update({ where: { id: req.user.id }, data: { fcmToken: req.body.fcmToken } });

    // Update only the session that belongs to the requesting device.
    // updateMany is intentional here: if the session row was evicted or doesn't exist yet
    // this is a no-op rather than a 404, which is the correct silent-fail behaviour for FCM.
    await prisma.session.updateMany({
      where: { userId: req.user.id, deviceId },
      data: { fcmToken: req.body.fcmToken, lastSeenAt: new Date() },
    });

    return ResponseHandler.success(res, { message: 'FCM token updated successfully' });
  }
}
