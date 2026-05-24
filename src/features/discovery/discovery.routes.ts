import { requireAuth } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { GetDiscoveryFeedController } from './controllers/get-discovery-feed.controller';
import { SwipeController } from './controllers/swipe.controller';
import { GetWhoLikedMeController } from './controllers/get-who-liked-me.controller';

class DiscoveryRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    this.router.get('/feed', requireAuth, GetDiscoveryFeedController.prototype.execute);
    this.router.post('/swipe', requireAuth, SwipeController.prototype.execute);
    this.router.get('/likes/me', requireAuth, GetWhoLikedMeController.prototype.execute);

    return this.router;
  }
}

export const discoveryRoutes = new DiscoveryRoutes();
