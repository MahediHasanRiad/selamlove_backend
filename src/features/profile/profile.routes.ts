import { requireAuth } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { ChangePasswordController } from './controllers/change-password.controller';
import { GetProfileController } from './controllers/get-profile.controller';
import { UpdateProfileController } from './controllers/update-profile.controller';
import { UploadAvatarController } from './controllers/upload-avatar.controller';

import { Upload } from '@global/helpers/upload';
import { GetVisibilityController } from './controllers/get-visibility.controller';
import { UpdateVisibilityController } from './controllers/update-visibility.controller';
import { GetUserProfileController } from './controllers/get-user-profile.controller';

class ProfileRoutes {
  private router: Router;
  private upload: Upload;

  constructor() {
    this.router = express.Router();
    this.upload = new Upload('avatar', 1, 50 * 1024 * 1024);
  }

  public routes(): Router {
    this.router.get('/', requireAuth, GetProfileController.prototype.execute);
    this.router.put('/', requireAuth, UpdateProfileController.prototype.execute);
    this.router.post(
      '/avatar',
      requireAuth,
      this.upload.handle.bind(this.upload),
      UploadAvatarController.prototype.execute,
    );
    this.router.put('/change-password', requireAuth, ChangePasswordController.prototype.execute);
    this.router.get('/visibility', requireAuth, GetVisibilityController.prototype.execute);
    this.router.patch('/visibility', requireAuth, UpdateVisibilityController.prototype.execute);
    this.router.get('/:userId', requireAuth, GetUserProfileController.prototype.execute);

    return this.router;
  }
}

export const profileRoutes: ProfileRoutes = new ProfileRoutes();
