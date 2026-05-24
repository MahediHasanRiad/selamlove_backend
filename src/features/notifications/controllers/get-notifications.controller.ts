import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { notificationService } from '@service/db/notification.service';
import type { Request, Response } from 'express';

export class GetNotificationsController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const onlyUnread = req.query.unread === 'true';

    const { notifications, nextCursor } = await notificationService.getNotifications(
      userId,
      limit,
      cursor,
      onlyUnread,
    );

    return ResponseHandler.success(res, {
      message: 'Notifications retrieved',
      data: { notifications, nextCursor },
    });
  }
}
