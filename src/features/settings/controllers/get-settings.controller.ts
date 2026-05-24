import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class GetSettingsController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const [profile, notifPrefs] = await Promise.all([
      prisma.profile.findUnique({
        where: { userId: req.user.id },
        select: { visibilityMode: true },
      }),
      // upsert so the first read always returns a row with defaults
      prisma.notificationPreferences.upsert({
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
      }),
    ]);

    return ResponseHandler.success(res, {
      message: 'Settings fetched',
      data: {
        privacy: {
          visibilityMode: profile?.visibilityMode ?? 'EVERYONE',
        },
        notifications: notifPrefs,
      },
    });
  }
}
