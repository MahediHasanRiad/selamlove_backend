import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { userCache } from '@service/redis/user.cache';
import type { Request, Response } from 'express';

const CACHE_TTL = 60 * 15; // 15 minutes

export class AuthMeController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const cacheKey = `user:${req.user.id}`;

    const cached = await userCache.getUserFromCache(cacheKey);
    if (cached) {
      return ResponseHandler.success(res, {
        message: 'Current user fetched successfully',
        data: { user: cached },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        twoFactorEnabled: true,
        profile: {
          select: {
            avatarUrl: true,
            avatarId: true,
            onboardingComplete: true,
          },
        },
        subscription: {
          select: {
            plan: true,
            status: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotAuthorizedError('User not found');
    }

    const payload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      avatarUrl: user.profile?.avatarUrl ?? null,
      avatarId: user.profile?.avatarId ?? null,
      subscriptionPlan: user.subscription?.plan ?? 'FREE',
      subscriptionStatus: user.subscription?.status ?? 'ACTIVE',
      onboardingComplete: user.profile?.onboardingComplete ?? false,
    };

    await userCache.saveUserToCache(cacheKey, payload, CACHE_TTL);

    return ResponseHandler.success(res, {
      message: 'Current user fetched successfully',
      data: { user: payload },
    });
  }
}
