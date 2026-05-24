import { requireAuth, requireRole } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { UserManagementController } from './controllers/user-management.controller';

class AdminRoutes {
  private router: Router;
  private userManagementController: UserManagementController;

  constructor() {
    this.router = express.Router();
    this.userManagementController = new UserManagementController();
  }

  public routes(): Router {
    this.router.get(
      '/users',
      requireAuth,
      requireRole('ADMIN'),
      this.userManagementController.getAllUsers.bind(this.userManagementController),
    );
    this.router.get(
      '/users/:id',
      requireAuth,
      requireRole('ADMIN'),
      this.userManagementController.getUserById.bind(this.userManagementController),
    );
    this.router.patch(
      '/users/:id/status',
      requireAuth,
      requireRole('ADMIN'),
      this.userManagementController.updateUser.bind(this.userManagementController),
    );
    this.router.delete(
      '/users/:id',
      requireAuth,
      requireRole('ADMIN'),
      this.userManagementController.deleteUser.bind(this.userManagementController),
    );

    return this.router;
  }
}

export const adminRoutes: AdminRoutes = new AdminRoutes();
