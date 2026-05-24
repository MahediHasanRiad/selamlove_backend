import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ResponseHandler } from '@global/helpers/response.handler';
import { tokenHelper } from '@global/helpers/token.helper';
import { OtpPurpose } from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import emailQueue from '@service/queues/email.queue';
import { notificationPrefsCache } from '@service/redis/notification-prefs.cache';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { resetPasswordSchema } from '../schemas/reset-password.schema';

export class ResetPasswordController {
  @catchAsync()
  @zodValidation(resetPasswordSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { email, code, password } = req.body;

    await otpService.verifyOtp(email, OtpPurpose.PASSWORD_RESET, code);
    const updatedUser = await prisma.user.update({
      where: { email, isEmailVerified: true },
      data: { password: await bcrypt.hash(password, 12) },
    });
    await tokenHelper.revokeAllTokens(updatedUser.id);

    const prefs = await notificationPrefsCache.get(updatedUser.id);
    if (!prefs || prefs.emailSecurityAlerts) {
      emailQueue.addEmailJob('passwordChange', {
        receiverEmail: email,
        subject: 'Your password was changed',
        templateName: 'password-change',
        templateData: { username: updatedUser.name ?? 'there' },
      });
    }

    return ResponseHandler.success(res, { message: 'Password reset successfully' });
  }
}
