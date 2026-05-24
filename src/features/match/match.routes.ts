import { requireAuth } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { GetMatchesController } from './controllers/get-matches.controller';
import { GetMatchDetailController } from './controllers/get-match-detail.controller';
import { UnmatchController } from './controllers/unmatch.controller';

class MatchRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    this.router.get('/', requireAuth, GetMatchesController.prototype.execute);
    this.router.get('/:matchId', requireAuth, GetMatchDetailController.prototype.execute);
    this.router.delete('/:matchId', requireAuth, UnmatchController.prototype.execute);

    return this.router;
  }
}

export const matchRoutes = new MatchRoutes();
