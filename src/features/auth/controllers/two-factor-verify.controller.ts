import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { tokenHelper } from '@global/helpers/token.helper';
import { OtpPurpose, TwoFactorMethod } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import type { Request, Response } from 'express';
import { twoFactorVerifySchema } from '../schemas/two-factor.schema';
import { issueLoginResponse } from './auth-common';

export class TwoFactorVerifyController {
  @catchAsync()
  @zodValidation(twoFactorVerifySchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { preToken, code, isBackupCode } = req.body;
    const payload = tokenHelper.verifyPreTwoFactorToken(preToken);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { subscription: true, profile: true },
    });

    if (!user) {
      throw new NotAuthorizedError('INVALID_TOKEN');
    }

    if (user.twoFactorMethod === TwoFactorMethod.TOTP) {
      if (isBackupCode) {
        await otpService.verifyTotpBackupCode(user.id, code);
      } else {
        await otpService.verifyTotp(user.id, code);
      }
    } else {
      await otpService.verifyOtp(user.email, OtpPurpose.TWO_FACTOR, code);
    }

    const data = await issueLoginResponse(user, req);
    return ResponseHandler.success(res, { message: 'Two-factor verification successful', data });
  }
}
