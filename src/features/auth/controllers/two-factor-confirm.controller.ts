import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { OtpPurpose, TwoFactorMethod } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import type { Request, Response } from 'express';
import { twoFactorConfirmSchema } from '../schemas/two-factor.schema';

export class TwoFactorConfirmController {
  @catchAsync()
  @zodValidation(twoFactorConfirmSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id || !req.user.email) {
      throw new NotAuthorizedError('UNAUTHORIZED');
    }

    if (req.body.method === TwoFactorMethod.TOTP) {
      await otpService.verifyTotp(req.user.id, req.body.code);
    } else {
      await otpService.verifyOtp(req.user.email, OtpPurpose.TWO_FACTOR, req.body.code);
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: { twoFactorEnabled: true, twoFactorMethod: req.body.method },
    });

    return ResponseHandler.success(res, { message: 'Two-factor authentication enabled' });
  }
}
