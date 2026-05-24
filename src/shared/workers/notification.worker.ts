import { config } from '@config/config';
import type { Logger } from '@config/logger';
import { prisma } from '@config/db';
import { pushService } from '@service/push/push.service';
import { notificationPrefsCache } from '@service/redis/notification-prefs.cache';
import { socketIOChatObject } from '@socket/chat';
import type { Job } from 'bullmq';
import type { NotificationType } from '@root/generated/prisma';

class NotificationWorker {
  private readonly log: Logger;

  constructor() {
    this.log = config.logger;
  }

  async persistNotification(job: Job): Promise<void> {
    const { userId, type, title, body, dataJson } = job.data as {
      userId: string;
      type: NotificationType;
      title: string;
      body: string;
      dataJson?: string;
    };

    try {
      await prisma.notification.create({
        data: { userId, type, title, body, dataJson, isSent: true },
      });

      // Push live unread count to all the user's connected devices
      if (socketIOChatObject) {
        const count = await prisma.notification.count({ where: { userId, isRead: false } });
        socketIOChatObject.to(`user:${userId}`).emit('notification-count', { count });
      }

      await job.updateProgress(100);
      this.log.info(`[NotificationWorker] Notification persisted for user ${userId}`);
    } catch (error) {
      this.log.error(
        `[NotificationWorker] persistNotification failed: ${(error as Error).message}`,
        { jobId: job.id },
      );
      throw error;
    }
  }

  async sendPush(job: Job): Promise<void> {
    const { userId, title, body, data } = job.data as {
      userId: string;
      title: string;
      body: string;
      data?: Record<string, string>;
    };

    try {
      let prefs = await notificationPrefsCache.get(userId);
      if (!prefs) {
        const dbPrefs = await prisma.notificationPreferences.findUnique({ where: { userId } });
        if (dbPrefs) {
          prefs = {
            pushNewMatches: dbPrefs.pushNewMatches,
            pushMessages: dbPrefs.pushMessages,
            pushProfileLikes: dbPrefs.pushProfileLikes,
            emailSecurityAlerts: dbPrefs.emailSecurityAlerts,
            emailNewMatches: dbPrefs.emailNewMatches,
            emailMessages: dbPrefs.emailMessages,
          };
        }
      }

      if (prefs) {
        const notificationType = data?.type as NotificationType | undefined;
        const isDisabled =
          (notificationType === 'MATCH' && !prefs.pushNewMatches) ||
          (notificationType === 'MESSAGE' && !prefs.pushMessages) ||
          ((notificationType === 'LIKE' || notificationType === 'SUPERLIKE') &&
            !prefs.pushProfileLikes);

        if (isDisabled) {
          this.log.info(
            `[NotificationWorker] Push skipped — user ${userId} has ${notificationType} push disabled`,
          );
          return;
        }
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { fcmToken: true },
      });

      if (!user?.fcmToken) {
        this.log.info(`[NotificationWorker] No FCM token for user ${userId}, skipping push`);
        return;
      }

      await pushService.send(user.fcmToken, title, body, data);
      await job.updateProgress(100);
      this.log.info(`[NotificationWorker] Push sent to user ${userId}`);
    } catch (error) {
      this.log.error(`[NotificationWorker] sendPush failed: ${(error as Error).message}`, {
        jobId: job.id,
      });
      throw error;
    }
  }
}

const notificationWorker = new NotificationWorker();
export default notificationWorker;
