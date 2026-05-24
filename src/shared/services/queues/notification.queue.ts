import { BaseQueue } from '@service/queues/base.queue';
import { config } from '@config/config';
import type { Logger } from '@config/logger';
import notificationWorker from '@worker/notification.worker';
import { Worker } from 'bullmq';
import type { NotificationType } from '@root/generated/prisma';

const connection = {
  host: config.REDIS_HOST ?? '',
  port: config.REDIS_PORT ?? 6379,
  password: config.REDIS_PASSWORD ?? undefined,
};

export type NotificationJobName = 'persist-notification' | 'send-push';

class NotificationQueue extends BaseQueue {
  private readonly logger: Logger;
  private readonly worker: Worker;

  constructor() {
    super('notification');

    this.logger = config.logger;
    this.worker = new Worker(
      this.queue.name,
      async (job) => {
        switch (job.name as NotificationJobName) {
          case 'persist-notification':
            await notificationWorker.persistNotification(job);
            break;
          case 'send-push':
            await notificationWorker.sendPush(job);
            break;
          default:
            this.logger.warn(`[NotificationQueue] Unknown job name: ${job.name}`);
        }
      },
      { connection, concurrency: 10 },
    );

    this.worker.on('completed', (job) => {
      this.logger.info(`[Worker:notification] Job ${job.id} (${job.name}) completed`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(
        `[Worker:notification] Job ${job?.id} (${job?.name}) failed: ${err.message}`,
      );
    });

    this.worker.on('error', (err) => {
      this.logger.error(`[Worker:notification] Worker error: ${err.message}`);
    });
  }

  public addPersistJob(data: {
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    dataJson?: string;
  }): void {
    this.addJob('persist-notification', data);
  }

  public addPushJob(data: {
    userId: string;
    title: string;
    body: string;
    data?: Record<string, string>;
  }): void {
    this.addJob('send-push', data);
  }
}

const notificationQueue = new NotificationQueue();
export default notificationQueue;
