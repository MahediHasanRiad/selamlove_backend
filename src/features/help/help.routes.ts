import { requireAuth, requireRole } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { GetFaqsController } from './controllers/get-faqs.controller';
import { GetCommunityRulesController } from './controllers/get-community-rules.controller';
import { AdminListFaqsController } from './controllers/admin-list-faqs.controller';
import { AdminCreateFaqController } from './controllers/admin-create-faq.controller';
import { AdminUpdateFaqController } from './controllers/admin-update-faq.controller';
import { AdminDeleteFaqController } from './controllers/admin-delete-faq.controller';
import { AdminReorderFaqsController } from './controllers/admin-reorder-faqs.controller';
import { AdminUpsertCommunityRulesController } from './controllers/admin-upsert-community-rules.controller';

class HelpRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    // ── Public (authenticated users) ────────────────────────────────────────
    this.router.get('/faqs', requireAuth, GetFaqsController.prototype.execute);
    this.router.get('/community-rules', requireAuth, GetCommunityRulesController.prototype.execute);

    // ── Admin ────────────────────────────────────────────────────────────────
    this.router.get(
      '/admin/faqs',
      requireAuth,
      requireRole('ADMIN'),
      AdminListFaqsController.prototype.execute,
    );
    this.router.post(
      '/admin/faqs',
      requireAuth,
      requireRole('ADMIN'),
      AdminCreateFaqController.prototype.execute,
    );
    this.router.patch(
      '/admin/faqs/reorder',
      requireAuth,
      requireRole('ADMIN'),
      AdminReorderFaqsController.prototype.execute,
    );
    this.router.patch(
      '/admin/faqs/:id',
      requireAuth,
      requireRole('ADMIN'),
      AdminUpdateFaqController.prototype.execute,
    );
    this.router.delete(
      '/admin/faqs/:id',
      requireAuth,
      requireRole('ADMIN'),
      AdminDeleteFaqController.prototype.execute,
    );
    this.router.put(
      '/admin/community-rules',
      requireAuth,
      requireRole('ADMIN'),
      AdminUpsertCommunityRulesController.prototype.execute,
    );

    return this.router;
  }
}

export const helpRoutes: HelpRoutes = new HelpRoutes();
