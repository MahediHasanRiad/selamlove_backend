import { BaseQueue } from '@service/queues/base.queue';
import { config } from '@config/config';
import type { Logger } from '@config/logger';
import emailWorker from '@worker/email.worker';
import { Worker } from 'bullmq';

const connection = {
  host: config.REDIS_HOST ?? '',
  port: config.REDIS_PORT ?? 6379,
  password: config.REDIS_PASSWORD ?? undefined,
};

class EmailQueue extends BaseQueue {
  private readonly logger: Logger;
  private readonly worker: Worker;

  constructor() {
    super('emails');

    this.logger = config.logger;
    this.worker = new Worker(
      this.queue.name,
      async (job) => {
        await emailWorker.sendEmail(job);
      },
      {
        connection,
        concurrency: 10,
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.info(`[Worker:${job.name}] Job ${job.id} completed`, {
        jobName: job.name,
      });
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`[Worker:${job?.name ?? 'email'}] Job ${job?.id} failed: ${err.message}`);
    });

    this.worker.on('error', (err: Error) => {
      this.logger.error(`[Worker:emails] Worker error: ${err.message}`);
    });
  }

  public addEmailJob(name: string, data: Record<string, any>): void {
    this.addJob(name, data);
  }
}

const emailQueue = new EmailQueue();
export default emailQueue;
