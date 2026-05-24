import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { notificationPrefsCache } from '@service/redis/notification-prefs.cache';
import { tokenCache } from '@service/redis/token.cache';
import { userCache } from '@service/redis/user.cache';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { deleteAccountSchema } from '../schemas/delete-account.schema';

export class DeleteAccountController {
  @catchAsync()
  @zodValidation(deleteAccountSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const { email, password } = req.body as { email: string; password: string };
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, password: true },
    });

    if (!user) {
      throw new NotAuthorizedError('User not found');
    }

    if (user.email.toLowerCase() !== email.toLowerCase()) {
      throw new BadRequestError('Email does not match your account');
    }

    if (!user.password) {
      throw new BadRequestError('Password confirmation is not available for social login accounts');
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      throw new BadRequestError('Incorrect password');
    }

    // Gather IDs needed for FK-safe deletion order
    const [subscription, matchUsers] = await Promise.all([
      prisma.subscription.findUnique({ where: { userId }, select: { id: true } }),
      prisma.matchUser.findMany({ where: { userId }, select: { matchId: true } }),
    ]);

    const matchIds = matchUsers.map((m) => m.matchId);

    await prisma.$transaction([
      prisma.notificationPreferences.deleteMany({ where: { userId } }),
      prisma.notification.deleteMany({ where: { userId } }),
      prisma.kycVerification.deleteMany({ where: { userId } }),
      prisma.boost.deleteMany({ where: { userId } }),
      prisma.report.deleteMany({
        where: { OR: [{ reporterId: userId }, { reportedId: userId }] },
      }),
      ...(matchIds.length > 0
        ? [
            prisma.message.deleteMany({ where: { matchId: { in: matchIds } } }),
            prisma.matchUser.deleteMany({ where: { matchId: { in: matchIds } } }),
            prisma.match.deleteMany({ where: { id: { in: matchIds } } }),
          ]
        : []),
      prisma.swipe.deleteMany({
        where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
      }),
      prisma.totpSecret.deleteMany({ where: { userId } }),
      prisma.otpCode.deleteMany({ where: { userId } }),
      prisma.refreshToken.deleteMany({ where: { userId } }),
      prisma.session.deleteMany({ where: { userId } }),
      ...(subscription
        ? [prisma.billingEvent.deleteMany({ where: { subscriptionId: subscription.id } })]
        : []),
      prisma.subscription.deleteMany({ where: { userId } }),
      prisma.profile.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    // Clear all Redis caches for this user
    await Promise.allSettled([
      userCache.deleteUserFromCache(userId),
      notificationPrefsCache.del(userId),
      tokenCache.deleteRefreshToken(userId),
    ]);

    return ResponseHandler.deleted(res, { message: 'Account permanently deleted' });
  }
}
