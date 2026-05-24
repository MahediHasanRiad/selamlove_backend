import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ResponseHandler } from '@global/helpers/response.handler';
import { OtpPurpose } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import type { Request, Response } from 'express';
import { verifyEmailSchema } from '../schemas/verify-email.schema';

export class VerifyEmailController {
  @catchAsync()
  @zodValidation(verifyEmailSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { email, code } = req.body;

    await otpService.verifyOtp(email, OtpPurpose.EMAIL_VERIFY, code);
    await prisma.user.update({
      where: {
        email,
      },
      data: { isEmailVerified: true },
    });

    return ResponseHandler.success(res, { message: 'Email verified successfully' });
  }
}
