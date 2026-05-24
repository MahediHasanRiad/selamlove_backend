import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ForbiddenError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { tokenHelper } from '@global/helpers/token.helper';
import { OtpPurpose, TwoFactorMethod, type User } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import type { NextFunction, Request, Response } from 'express';
import passport from 'passport';
import { loginSchema } from '../schemas/login.schema';
import { issueLoginResponse } from './auth-common';

export class LoginController {
  @catchAsync()
  @zodValidation(loginSchema)
  public async execute(req: Request, res: Response, next: NextFunction): Promise<void> {
    passport.authenticate('local', { session: false }, async (error: Error, user: User | false) => {
      try {
        if (error) {
          return next(error);
        }

        if (!user) {
          return next(new NotAuthorizedError('INVALID_CREDENTIALS'));
        }

        if (!user.isEmailVerified) {
          return next(new ForbiddenError('EMAIL_NOT_VERIFIED'));
        }

        if (user.twoFactorEnabled && user.twoFactorMethod) {
          const preToken = tokenHelper.signPreTwoFactorToken(user.id);
          if (user.twoFactorMethod !== TwoFactorMethod.TOTP) {
            await otpService.sendOtp(user.email, OtpPurpose.TWO_FACTOR, user.twoFactorMethod);
          }

          return ResponseHandler.success(res, {
            message: 'Two-factor verification required',
            data: {
              requiresTwoFactor: true,
              twoFactorMethod: user.twoFactorMethod,
              preToken,
            },
          });
        }

        const data = await issueLoginResponse(user as any, req);
        return ResponseHandler.success(res, { message: 'Login successful', data });
      } catch (err) {
        return next(err);
      }
    })(req, res, next);
  }
}
