import { requireAuth } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { VerifySubscriptionController } from './controllers/verify-subscription.controller';
import { AppleWebhookController } from './controllers/apple-webhook.controller';
import { GoogleWebhookController } from './controllers/google-webhook.controller';
import { GetSubscriptionController } from './controllers/get-subscription.controller';

class SubscriptionRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    // Authenticated routes
    this.router.get('/', requireAuth, GetSubscriptionController.prototype.execute);
    this.router.post('/verify', requireAuth, VerifySubscriptionController.prototype.execute);

    // Webhook endpoints — no auth (verified by payload structure / signature)
    this.router.post('/apple', AppleWebhookController.prototype.execute);
    this.router.post('/google', GoogleWebhookController.prototype.execute);

    return this.router;
  }
}

export const subscriptionRoutes = new SubscriptionRoutes();
