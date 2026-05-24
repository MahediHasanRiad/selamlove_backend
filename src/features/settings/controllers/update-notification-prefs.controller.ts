import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { updateNotificationPrefsSchema } from '@feature/settings/schemas/update-notification-prefs.schema';
import type { UpdateNotificationPrefsInput } from '@feature/settings/schemas/update-notification-prefs.schema';
import { notificationPrefsCache } from '@service/redis/notification-prefs.cache';

export class UpdateNotificationPrefsController {
  @catchAsync()
  @zodValidation(updateNotificationPrefsSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const body = req.body as UpdateNotificationPrefsInput;

    // Build partial update — only fields the client sent
    const data: Partial<UpdateNotificationPrefsInput> = {};
    const fields: (keyof UpdateNotificationPrefsInput)[] = [
      'pushNewMatches',
      'pushMessages',
      'pushProfileLikes',
      'emailSecurityAlerts',
      'emailNewMatches',
      'emailMessages',
    ];
    for (const f of fields) {
      if (body[f] !== undefined) data[f] = body[f];
    }

    const prefs = await prisma.notificationPreferences.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, ...data },
      update: data,
      select: {
        pushNewMatches: true,
        pushMessages: true,
        pushProfileLikes: true,
        emailSecurityAlerts: true,
        emailNewMatches: true,
        emailMessages: true,
      },
    });

    await notificationPrefsCache.set(req.user.id, prefs);

    return ResponseHandler.updated(res, {
      message: 'Notification preferences updated',
      data: prefs,
    });
  }
}
