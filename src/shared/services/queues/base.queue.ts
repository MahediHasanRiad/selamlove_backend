import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { config } from '@config/config';
import type { Logger } from '@config/logger';
import type { Job, JobsOptions, Processor, WorkerOptions } from 'bullmq';
import { Queue, QueueEvents, Worker } from 'bullmq';

type IBaseJobData = Record<string, any>;

const connection = {
  host: config.REDIS_HOST ?? '',
  port: config.REDIS_PORT ?? 6379,
  password: config.REDIS_PASSWORD ?? undefined,
};

const defaultJobOptions: JobsOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: { count: 0 }, // remove immediately on complete
  removeOnFail: { count: 5 }, // keep only last 5 failed jobs
};

let bullAdapters: BullMQAdapter[] = [];
export const serverAdapter: ExpressAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/queues');

export abstract class BaseQueue {
  queue: Queue<IBaseJobData>;
  private log: Logger;
  private queueEvents: QueueEvents;

  constructor(queueName: string) {
    // ─────────────────────────────────────────
    // Queue
    // ─────────────────────────────────────────
    this.queue = new Queue<IBaseJobData>(queueName, {
      connection,
      defaultJobOptions,
    });

    // BullMQ emits 'error' events for Redis/network issues.
    // Without listeners, EventEmitter can crash the process.
    this.queue.on('error', (err: Error) => {
      this.log.error(`[Queue:${queueName}] Queue error: ${err.message}`);
    });

    // ─────────────────────────────────────────
    // Logger
    // ─────────────────────────────────────────
    this.log = config.logger; // Use global logger with context

    // ─────────────────────────────────────────
    // QueueEvents — replaces global:* listeners
    // BullMQ requires a separate QueueEvents
    // instance for listening to queue-level events
    // ─────────────────────────────────────────
    this.queueEvents = new QueueEvents(queueName, { connection });

    this.queueEvents.on('completed', ({ jobId }) => {
      this.log.info(`[Queue:${queueName}] Job ${jobId} completed`);
    });

    this.queueEvents.on('stalled', ({ jobId }) => {
      this.log.info(`[Queue:${queueName}] Job ${jobId} is stalled`);
    });

    this.queueEvents.on('failed', ({ jobId, failedReason }) => {
      this.log.error(`[Queue:${queueName}] Job ${jobId} failed: ${failedReason}`);
    });

    this.queueEvents.on('error', (err: Error) => {
      this.log.error(`[Queue:${queueName}] QueueEvents error: ${err.message}`);
    });

    // ─────────────────────────────────────────
    // Bull Board
    // ─────────────────────────────────────────
    bullAdapters.push(new BullMQAdapter(this.queue));
    bullAdapters = [...new Set(bullAdapters)];

    createBullBoard({ queues: bullAdapters, serverAdapter });

    // ─────────────────────────────────────────
    // Periodic cleanup
    // BullMQ handles removeOnComplete/removeOnFail
    // automatically — but we keep manual obliterate
    // for any stuck jobs in edge cases
    // ─────────────────────────────────────────
    setInterval(
      async () => {
        try {
          // drain+clean completed jobs older than 10 min
          await this.queue.clean(10 * 60 * 1000, 100, 'completed');
          // clean failed jobs older than 10 min
          await this.queue.clean(10 * 60 * 1000, 100, 'failed');
          // clean waiting jobs older than 30 min
          await this.queue.clean(30 * 60 * 1000, 100, 'wait');
          // clean delayed jobs older than 5 min
          await this.queue.clean(5 * 60 * 1000, 100, 'active');

          this.log.info(`[Queue:${queueName}] Old jobs cleaned`);
        } catch (err) {
          this.log.error(`Queue cleanup error: ${(err as Error).message}`);
        }
      },
      5 * 60 * 1000,
    );
  }

  // ─────────────────────────────────────────
  // addJob
  // BullMQ: queue.add(name, data, options)
  // Same signature — just options type changed
  // ─────────────────────────────────────────
  protected addJob(name: string, data: IBaseJobData, options?: JobsOptions): void {
    this.queue
      .add(name, data, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: { count: 0 },
        removeOnFail: { count: 5 },
        ...options,
      })
      .catch((err: Error) => {
        this.log.error(`Failed to add job ${name}: ${err.message}`);
      });
  }

  // ─────────────────────────────────────────
  // processJob
  // Bull:   queue.process(name, concurrency, callback)
  // BullMQ: new Worker(name, processor, { connection, concurrency })
  //
  // Returns the Worker so subclasses can
  // attach extra listeners if needed
  // ─────────────────────────────────────────
  protected processJob(
    name: string,
    concurrency: number,
    callback: Processor<IBaseJobData>,
    workerOptions?: Omit<WorkerOptions, 'connection' | 'concurrency'>,
  ): Worker<IBaseJobData> {
    const worker = new Worker<IBaseJobData>(
      this.queue.name,
      async (job: Job<IBaseJobData>) => {
        // Only process jobs matching this name
        if (job.name === name) {
          return callback(job);
        }
      },
      {
        connection,
        concurrency,
        ...workerOptions,
      },
    );

    worker.on('completed', (job: Job) => {
      this.log.info(`[Worker:${name}] Job ${job.id} completed`);
    });

    worker.on('failed', (job: Job | undefined, err: Error) => {
      this.log.error(`[Worker:${name}] Job ${job?.id} failed: ${err.message}`);
    });

    worker.on('error', (err: Error) => {
      this.log.error(`[Worker:${name}] Worker error: ${err.message}`);
    });

    return worker;
  }

  // ─────────────────────────────────────────
  // Graceful shutdown — call on app termination
  // ─────────────────────────────────────────
  async close(): Promise<void> {
    await this.queue.close();
    await this.queueEvents.close();
  }
}
