import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { OtpPurpose, TwoFactorMethod } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import type { Request, Response } from 'express';
import { twoFactorSetupSchema } from '../schemas/two-factor.schema';

export class TwoFactorSetupController {
  @catchAsync()
  @zodValidation(twoFactorSetupSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id || !req.user.email) {
      throw new NotAuthorizedError('UNAUTHORIZED');
    }

    // Already enabled 2FA, just return success
    if (req.user.twoFactorEnabled) {
      return ResponseHandler.success(res, {
        message: 'Two-factor authentication is already enabled',
      });
    }

    if (req.body.method === TwoFactorMethod.TOTP) {
      const data = await otpService.setupTotp(req.user.id);

      return ResponseHandler.success(res, { message: 'TOTP setup created', data });
    }

    await otpService.sendOtp(req.user.email, OtpPurpose.TWO_FACTOR, req.body.method);
    return ResponseHandler.success(res, { message: 'Two-factor code sent successfully' });
  }
}
