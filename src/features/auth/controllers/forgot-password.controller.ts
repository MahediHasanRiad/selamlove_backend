import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ResponseHandler } from '@global/helpers/response.handler';
import { OtpPurpose, TwoFactorMethod } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import type { Request, Response } from 'express';
import { forgotPasswordSchema } from '../schemas/forgot-password.schema';

export class ForgotPasswordController {
  @catchAsync()
  @zodValidation(forgotPasswordSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const user = await prisma.user.findUnique({ where: { email: req.body.email } });

    if (user) {
      await otpService.sendOtp(user.email, OtpPurpose.PASSWORD_RESET, TwoFactorMethod.EMAIL);
    }

    return ResponseHandler.success(res, {
      message: 'A password reset code has been sent to your email',
      data: { userId: user?.id },
    });
  }
}
