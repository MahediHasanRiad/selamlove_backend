import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { notificationService } from '@service/db/notification.service';
import { socketIOChatObject } from '@socket/chat';
import type { Request, Response } from 'express';

export class MarkAllReadController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;
    const count = await notificationService.markAllRead(userId);

    if (socketIOChatObject) {
      socketIOChatObject.to(`user:${userId}`).emit('notifications-read-all');
      socketIOChatObject.to(`user:${userId}`).emit('notification-count', { count: 0 });
    }

    return ResponseHandler.success(res, {
      message: 'All notifications marked as read',
      data: { updated: count },
    });
  }
}
