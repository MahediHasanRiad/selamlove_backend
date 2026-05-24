import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { notificationPrefsCache } from '@service/redis/notification-prefs.cache';

export class GetNotificationPrefsController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const cached = await notificationPrefsCache.get(req.user.id);
    if (cached) {
      return ResponseHandler.success(res, {
        message: 'Notification preferences fetched',
        data: cached,
      });
    }

    // upsert so the first read always returns a row with defaults
    const notifPrefs = await prisma.notificationPreferences.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id },
      update: {},
      select: {
        pushNewMatches: true,
        pushMessages: true,
        pushProfileLikes: true,
        emailSecurityAlerts: true,
        emailNewMatches: true,
        emailMessages: true,
      },
    });

    await notificationPrefsCache.set(req.user.id, notifPrefs);

    return ResponseHandler.success(res, {
      message: 'Notification preferences fetched',
      data: notifPrefs,
    });
  }
}
