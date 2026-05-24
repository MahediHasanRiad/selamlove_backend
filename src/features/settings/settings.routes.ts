import { requireAuth } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { GetNotificationPrefsController } from './controllers/get-notification-prefs.controller';
import { UpdateNotificationPrefsController } from './controllers/update-notification-prefs.controller';

class SettingsRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    this.router.get(
      '/notifications',
      requireAuth,
      GetNotificationPrefsController.prototype.execute,
    );
    this.router.patch(
      '/notifications',
      requireAuth,
      UpdateNotificationPrefsController.prototype.execute,
    );

    return this.router;
  }
}

export const settingsRoutes: SettingsRoutes = new SettingsRoutes();
