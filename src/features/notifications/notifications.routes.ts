import { requireAuth } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { GetNotificationsController } from './controllers/get-notifications.controller';
import { GetUnreadCountController } from './controllers/get-unread-count.controller';
import { MarkReadController } from './controllers/mark-read.controller';
import { MarkAllReadController } from './controllers/mark-all-read.controller';
import { DeleteNotificationController } from './controllers/delete-notification.controller';
import { DeleteAllNotificationsController } from './controllers/delete-all-notifications.controller';

class NotificationsRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    this.router.get('/', requireAuth, GetNotificationsController.prototype.execute);
    this.router.get('/unread-count', requireAuth, GetUnreadCountController.prototype.execute);
    this.router.patch('/read-all', requireAuth, MarkAllReadController.prototype.execute);
    this.router.patch('/:id/read', requireAuth, MarkReadController.prototype.execute);
    this.router.delete('/', requireAuth, DeleteAllNotificationsController.prototype.execute);
    this.router.delete('/:id', requireAuth, DeleteNotificationController.prototype.execute);

    return this.router;
  }
}

export const notificationsRoutes: NotificationsRoutes = new NotificationsRoutes();
