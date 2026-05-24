import { BaseQueue } from '@service/queues/base.queue';
import { config } from '@config/config';
import type { Logger } from '@config/logger';
import chatWorker from '@worker/chat.worker';
import { Worker } from 'bullmq';

const connection = {
  host: config.REDIS_HOST ?? '',
  port: config.REDIS_PORT ?? 6379,
  password: config.REDIS_PASSWORD ?? undefined,
};

export type ChatJobName = 'add-message' | 'mark-read' | 'delete-message';

class ChatQueue extends BaseQueue {
  private readonly logger: Logger;
  private readonly worker: Worker;

  constructor() {
    super('chat');

    this.logger = config.logger;
    this.worker = new Worker(
      this.queue.name,
      async (job) => {
        switch (job.name as ChatJobName) {
          case 'add-message':
            await chatWorker.persistMessage(job);
            break;
          case 'mark-read':
            await chatWorker.markRead(job);
            break;
          case 'delete-message':
            await chatWorker.deleteMessage(job);
            break;
          default:
            this.logger.warn(`[ChatQueue] Unknown job name: ${job.name}`);
        }
      },
      { connection, concurrency: 20 },
    );

    this.worker.on('completed', (job) => {
      this.logger.info(`[Worker:chat] Job ${job.id} (${job.name}) completed`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`[Worker:chat] Job ${job?.id} (${job?.name}) failed: ${err.message}`);
    });

    this.worker.on('error', (err) => {
      this.logger.error(`[Worker:chat] Worker error: ${err.message}`);
    });
  }

  public addMessageJob(data: {
    id: string;
    matchId: string;
    senderId: string;
    content: string;
    type?: string;
    mediaUrl?: string;
  }): void {
    this.addJob('add-message', data);
  }

  public addMarkReadJob(data: { matchId: string; readerId: string }): void {
    this.addJob('mark-read', data);
  }

  public addDeleteMessageJob(data: {
    messageId: string;
    requesterId: string;
    matchId: string;
  }): void {
    this.addJob('delete-message', data);
  }
}

const chatQueue = new ChatQueue();
export default chatQueue;
