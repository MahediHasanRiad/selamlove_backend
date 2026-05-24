import { config } from '@config/config';
import type { Logger } from '@config/logger';
import { BaseQueue } from '@service/queues/base.queue';
import cleanupWorker from '@worker/cleanup.worker';
import { Worker } from 'bullmq';

const connection = {
  host: config.REDIS_HOST ?? '',
  port: config.REDIS_PORT ?? 6379,
  password: config.REDIS_PASSWORD ?? undefined,
};

class CleanupQueue extends BaseQueue {
  private readonly logger: Logger;
  private readonly worker: Worker;

  constructor() {
    super('cleanup');

    this.logger = config.logger;

    // Register a daily cron scheduler at 02:00 UTC.
    // upsertJobScheduler is idempotent — safe to call on every boot.
    this.queue
      .upsertJobScheduler(
        'daily-db-cleanup',
        { pattern: '0 2 * * *' },
        {
          name: 'daily-cleanup',
          data: {},
          opts: { removeOnComplete: { count: 1 }, removeOnFail: { count: 5 } },
        },
      )
      .catch((err: Error) => {
        this.logger.error(`[CleanupQueue] Failed to register job scheduler: ${err.message}`);
      });

    this.worker = new Worker(
      this.queue.name,
      async (job) => {
        await cleanupWorker.runCleanup(job);
      },
      { connection, concurrency: 1 },
    );

    this.worker.on('completed', (job) => {
      this.logger.info(`[Worker:cleanup] Job ${job.id} (${job.name}) completed`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`[Worker:cleanup] Job ${job?.id} failed: ${err.message}`);
    });

    this.worker.on('error', (err: Error) => {
      this.logger.error(`[Worker:cleanup] Worker error: ${err.message}`);
    });
  }

  // Trigger an immediate cleanup — useful from an admin endpoint or manual run
  public addCleanupJob(): void {
    this.addJob(
      'daily-cleanup',
      {},
      {
        removeOnComplete: { count: 1 },
        removeOnFail: { count: 5 },
      },
    );
  }
}

const cleanupQueue = new CleanupQueue();
export default cleanupQueue;
