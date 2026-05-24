import { requireAuth } from '@config/passport';
import {
  authRateLimiter,
  deleteAccountRateLimiter,
  forgotPasswordRateLimiter,
  registerRateLimiter,
  resendVerificationRateLimiter,
} from '@global/helpers/rate-limit.helper';
import type { Router } from 'express';
import express from 'express';
import { AppleController } from './controllers/apple.controller';
import { DeleteAccountController } from './controllers/delete-account.controller';
import { FacebookController } from './controllers/facebook.controller';
import { ForgotPasswordController } from './controllers/forgot-password.controller';
import { GoogleController } from './controllers/google.controller';
import { LoginController } from './controllers/login.controller';
import { LogoutController } from './controllers/logout.controller';
import { AuthMeController } from './controllers/me.controller';
import { RefreshController } from './controllers/refresh.controller';
import { RegisterController } from './controllers/register.controller';
import { ResendVerificationController } from './controllers/resend-verification.controller';
import { ResetPasswordController } from './controllers/reset-password.controller';
import { TwoFactorConfirmController } from './controllers/two-factor-confirm.controller';
import { TwoFactorDisableController } from './controllers/two-factor-disable.controller';
import { TwoFactorSetupController } from './controllers/two-factor-setup.controller';
import { TwoFactorVerifyController } from './controllers/two-factor-verify.controller';
import { UpdateFcmController } from './controllers/update-fcm.controller';
import { VerifyEmailController } from './controllers/verify-email.controller';

class AuthRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
    this.router.use('/auth', this.routes());
  }

  public routes(): Router {
    this.router.post('/register', registerRateLimiter, RegisterController.prototype.execute);
    this.router.post('/verify-email', VerifyEmailController.prototype.execute);
    this.router.post(
      '/resend-verification',
      resendVerificationRateLimiter,
      ResendVerificationController.prototype.execute,
    );
    this.router.post('/login', authRateLimiter, LoginController.prototype.execute);
    this.router.post('/2fa/setup', requireAuth, TwoFactorSetupController.prototype.execute);
    this.router.post('/2fa/verify', TwoFactorVerifyController.prototype.execute);
    this.router.post('/2fa/confirm', requireAuth, TwoFactorConfirmController.prototype.execute);
    this.router.delete('/2fa', requireAuth, TwoFactorDisableController.prototype.execute);
    this.router.post('/google/token', GoogleController.prototype.execute);
    this.router.post('/apple/token', AppleController.prototype.execute);
    this.router.post('/facebook/token', FacebookController.prototype.execute);
    this.router.post('/refresh', RefreshController.prototype.execute);
    this.router.post('/logout', requireAuth, LogoutController.prototype.execute);
    this.router.post(
      '/forgot-password',
      forgotPasswordRateLimiter,
      ForgotPasswordController.prototype.execute,
    );
    this.router.post('/reset-password', ResetPasswordController.prototype.execute);
    this.router.get('/me', requireAuth, AuthMeController.prototype.execute);
    this.router.put('/fcm-token', requireAuth, UpdateFcmController.prototype.execute);
    this.router.delete(
      '/delete-account',
      requireAuth,
      deleteAccountRateLimiter,
      DeleteAccountController.prototype.execute,
    );

    return this.router;
  }
}

export const authRoutes: AuthRoutes = new AuthRoutes();
