import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ResponseHandler } from '@global/helpers/response.handler';
import { OtpPurpose, TwoFactorMethod } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import type { Request, Response } from 'express';
import { resendVerificationSchema } from '../schemas/verify-email.schema';

export class ResendVerificationController {
  @catchAsync()
  @zodValidation(resendVerificationSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { email } = req.body;
    await otpService.sendOtp(email, OtpPurpose.EMAIL_VERIFY, TwoFactorMethod.EMAIL);

    return ResponseHandler.success(res, { message: 'Verification code sent successfully' });
  }
}
