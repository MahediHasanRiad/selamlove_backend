import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { notificationService } from '@service/db/notification.service';
import { socketIOChatObject } from '@socket/chat';
import type { Request, Response } from 'express';

export class DeleteNotificationController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;
    const id = req.params.id as string;
    const deleted = await notificationService.deleteOne(userId, id);

    if (!deleted) throw new NotFoundError('Notification not found');

    if (socketIOChatObject) {
      const count = await notificationService.getUnreadCount(userId);
      socketIOChatObject.to(`user:${userId}`).emit('notification-deleted', { id });
      socketIOChatObject.to(`user:${userId}`).emit('notification-count', { count });
    }

    return ResponseHandler.success(res, { message: 'Notification deleted' });
  }
}
