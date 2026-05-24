import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { notificationService } from '@service/db/notification.service';
import { socketIOChatObject } from '@socket/chat';
import type { Request, Response } from 'express';

export class DeleteAllNotificationsController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;
    // ?read=true → delete only read notifications; omitted → delete all
    const onlyRead = req.query.read === 'true';
    const deleted = await notificationService.deleteAll(userId, onlyRead);

    if (socketIOChatObject) {
      socketIOChatObject.to(`user:${userId}`).emit('notifications-deleted-all', { onlyRead });
      // deleting only read ones leaves unread count unchanged; deleting all clears it
      const count = onlyRead ? await notificationService.getUnreadCount(userId) : 0;
      socketIOChatObject.to(`user:${userId}`).emit('notification-count', { count });
    }

    return ResponseHandler.success(res, {
      message: onlyRead ? 'Read notifications deleted' : 'All notifications deleted',
      data: { deleted },
    });
  }
}
