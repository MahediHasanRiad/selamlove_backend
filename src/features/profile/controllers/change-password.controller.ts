import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { tokenHelper } from '@global/helpers/token.helper';
import { userService } from '@service/db/user.service';
import { userCache } from '@service/redis/user.cache';
import emailQueue from '@service/queues/email.queue';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { changePasswordSchema } from '../schemas/change-password.schema';

export class ChangePasswordController {
  @catchAsync()
  @zodValidation(changePasswordSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const user = await userService.getUserByIdWithPassword(req.user.id);

    if (!user || !user.password) {
      throw new BadRequestError('Password change is not available for social login accounts.');
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new BadRequestError('Current password is incorrect.');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await userService.changePassword(req.user.id, hashedPassword);

    // Revoke all refresh tokens — forces re-login on all devices
    await tokenHelper.revokeAllTokens(req.user.id);

    // Invalidate lean cache
    await userCache.deleteUserFromCache(`user:${req.user.id}`);

    // Send password change notification email
    if (user?.email) {
      emailQueue.addEmailJob('passwordChange', {
        receiverEmail: user.email,
        subject: 'Your password was changed',
        templateName: 'password-change',
        templateData: { username: user.name ?? 'there' },
      });
    }

    return ResponseHandler.success(res, {
      message: 'Password changed successfully. Please log in again.',
    });
  }
}
