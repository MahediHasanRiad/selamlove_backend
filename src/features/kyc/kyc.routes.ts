import { requireAuth, requireRole } from '@config/passport';
import { Upload } from '@global/helpers/upload';
import type { Router } from 'express';
import express from 'express';
import { AdminListKycController } from './controllers/admin-list-kyc.controller';
import { AdminReviewKycController } from './controllers/admin-review-kyc.controller';
import { GetKycStatusController } from './controllers/get-kyc-status.controller';
import { SubmitKycController } from './controllers/submit-kyc.controller';

class KycRoutes {
  private router: Router;
  private upload: Upload;

  constructor() {
    this.router = express.Router();
    this.upload = new Upload(
      [
        { name: 'frontImage', maxCount: 1 },
        { name: 'backImage', maxCount: 1 },
      ],
      2,
      10 * 1024 * 1024, // 10 MB per file
    );
  }

  public routes(): Router {
    // User routes
    this.router.get('/status', requireAuth, GetKycStatusController.prototype.execute);
    this.router.post(
      '/submit',
      requireAuth,
      this.upload.handle.bind(this.upload),
      SubmitKycController.prototype.execute,
    );

    // Admin routes
    this.router.get(
      '/admin',
      requireAuth,
      requireRole('ADMIN'),
      AdminListKycController.prototype.execute,
    );
    this.router.patch(
      '/admin/:id/review',
      requireAuth,
      requireRole('ADMIN'),
      AdminReviewKycController.prototype.execute,
    );

    return this.router;
  }
}

export const kycRoutes: KycRoutes = new KycRoutes();
