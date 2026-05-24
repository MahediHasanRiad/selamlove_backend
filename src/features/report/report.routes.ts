import { requireAuth, requireRole } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { AdminGetReportController } from './controllers/admin-get-report.controller';
import { AdminListReportsController } from './controllers/admin-list-reports.controller';
import { AdminReviewReportController } from './controllers/admin-review-report.controller';
import { GetBlockedUsersController } from './controllers/get-blocked-users.controller';
import { GetMyReportsController } from './controllers/get-my-reports.controller';
import { GetReportReasonsController } from './controllers/get-report-reasons.controller';
import { SubmitReportController } from './controllers/submit-report.controller';
import { UnblockUserController } from './controllers/unblock-user.controller';

class ReportRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    // ── Public (authenticated user) ─────────────────────────────────────────
    this.router.get('/reasons', requireAuth, GetReportReasonsController.prototype.execute);
    this.router.post('/', requireAuth, SubmitReportController.prototype.execute);
    this.router.get('/mine', requireAuth, GetMyReportsController.prototype.execute);
    this.router.get('/blocked', requireAuth, GetBlockedUsersController.prototype.execute);
    this.router.delete('/block/:userId', requireAuth, UnblockUserController.prototype.execute);

    // ── Admin ───────────────────────────────────────────────────────────────
    this.router.get(
      '/admin',
      requireAuth,
      requireRole('ADMIN'),
      AdminListReportsController.prototype.execute,
    );
    this.router.get(
      '/admin/:id',
      requireAuth,
      requireRole('ADMIN'),
      AdminGetReportController.prototype.execute,
    );
    this.router.patch(
      '/admin/:id/review',
      requireAuth,
      requireRole('ADMIN'),
      AdminReviewReportController.prototype.execute,
    );

    return this.router;
  }
}

export const reportRoutes: ReportRoutes = new ReportRoutes();
