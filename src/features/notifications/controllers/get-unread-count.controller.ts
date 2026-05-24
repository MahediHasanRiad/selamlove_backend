import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { notificationService } from '@service/db/notification.service';
import type { Request, Response } from 'express';

export class GetUnreadCountController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const count = await notificationService.getUnreadCount(req.user.id);

    return ResponseHandler.success(res, {
      message: 'Unread count retrieved',
      data: { count },
    });
  }
}
