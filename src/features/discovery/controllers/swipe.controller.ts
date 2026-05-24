import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError, ForbiddenError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { discoveryService } from '@service/db/discovery.service';
import notificationQueue from '@service/queues/notification.queue';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { swipeSchema } from '../schemas/swipe.schema';
import { socketIOChatObject } from '@socket/chat';

const FREE_DAILY_LIKE_LIMIT = 10;

export class SwipeController {
  @catchAsync()
  @zodValidation(swipeSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const { toUserId, action } = req.body as {
      toUserId: string;
      action: 'LIKE' | 'PASS' | 'SUPERLIKE';
    };
    const userId = req.user.id;

    if (userId === toUserId) {
      throw new BadRequestError('Cannot swipe on yourself');
    }

    const targetExists = await prisma.user.findUnique({
      where: { id: toUserId },
      select: { id: true },
    });
    if (!targetExists) {
      throw new BadRequestError('User not found');
    }

    // Enforce daily like limit for free users
    if (action !== 'PASS') {
      const subscription = await prisma.subscription.findUnique({
        where: { userId },
        select: { featUnlimitedLikes: true, status: true },
      });

      const hasUnlimitedLikes =
        subscription?.featUnlimitedLikes && subscription.status === 'ACTIVE';

      if (!hasUnlimitedLikes) {
        const todayCount = await discoveryService.getDailySwipeCount(userId);
        if (todayCount >= FREE_DAILY_LIKE_LIMIT) {
          throw new ForbiddenError(
            'Daily like limit reached. Upgrade to premium for unlimited likes.',
          );
        }
      }
    }

    const { matchId, isNewMatch } = await discoveryService.recordSwipe(userId, toUserId, action);

    if (action !== 'PASS') {
      const [swiperProfile, targetProfile] = await Promise.all([
        prisma.profile.findUnique({
          where: { userId },
          select: { name: true, avatarUrl: true },
        }),
        prisma.profile.findUnique({
          where: { userId: toUserId },
          select: { name: true, avatarUrl: true },
        }),
      ]);

      const fromName = swiperProfile?.name ?? 'Someone';
      const fromAvatarUrl = swiperProfile?.avatarUrl ?? null;

      if (isNewMatch && matchId) {
        const targetName = targetProfile?.name ?? 'Someone';
        const targetAvatarUrl = targetProfile?.avatarUrl ?? null;
        const title = 'New Match!';

        const notifyMatch = (
          recipientId: string,
          matchedUserId: string,
          matchedUserName: string,
          matchedUserAvatarUrl: string | null,
        ): void => {
          const body = `You and ${matchedUserName} matched. Say hello!`;
          const dataJson = JSON.stringify({ matchId, fromUserId: matchedUserId });

          if (socketIOChatObject) {
            socketIOChatObject.to(`user:${recipientId}`).emit('new-notification', {
              type: 'MATCH',
              matchId,
              fromUserId: matchedUserId,
              fromName: matchedUserName,
              fromAvatarUrl: matchedUserAvatarUrl,
            });
          }

          notificationQueue.addPersistJob({
            userId: recipientId,
            type: 'MATCH',
            title,
            body,
            dataJson,
          });

          notificationQueue.addPushJob({
            userId: recipientId,
            title,
            body,
            data: { type: 'MATCH', matchId, fromUserId: matchedUserId },
          });
        };

        notifyMatch(toUserId, userId, fromName, fromAvatarUrl);
        notifyMatch(userId, toUserId, targetName, targetAvatarUrl);
      } else if (action === 'LIKE') {
        if (socketIOChatObject) {
          socketIOChatObject.to(`user:${toUserId}`).emit('new-notification', {
            type: 'LIKE',
            fromUserId: userId,
            fromName,
            fromAvatarUrl,
          });
        }

        notificationQueue.addPersistJob({
          userId: toUserId,
          type: 'LIKE',
          title: 'Someone liked you!',
          body: `${fromName} liked your profile.`,
          dataJson: JSON.stringify({ fromUserId: userId }),
        });
      } else {
        // SUPERLIKE: real-time socket + Firebase push
        const title = 'You got a Super Like! ⭐';
        const body = `${fromName} super liked your profile!`;

        if (socketIOChatObject) {
          socketIOChatObject.to(`user:${toUserId}`).emit('new-notification', {
            type: 'SUPERLIKE',
            fromUserId: userId,
            fromName,
            fromAvatarUrl,
          });
        }

        notificationQueue.addPersistJob({
          userId: toUserId,
          type: 'SUPERLIKE',
          title,
          body,
          dataJson: JSON.stringify({ fromUserId: userId }),
        });

        notificationQueue.addPushJob({
          userId: toUserId,
          title,
          body,
          data: { type: 'SUPERLIKE', fromUserId: userId },
        });
      }
    }

    return ResponseHandler.success(res, {
      message: action === 'PASS' ? 'Passed' : matchId ? "It's a match!" : 'Like sent',
      data: { matched: !!matchId, matchId },
    });
  }
}
