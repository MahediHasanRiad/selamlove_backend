import { config } from '@config/config';
import type { Logger } from '@config/logger';
import { mailTransport } from '@service/emails/mail.transport';
import type { Job } from 'bullmq';

class EmailWorker {
  protected readonly log: Logger;

  constructor() {
    this.log = config.logger;
  }

  async sendEmail(job: Job): Promise<void> {
    try {
      await mailTransport.sendEmail(job.data);

      await job.updateProgress(100);

      this.log.info(`Email sent successfully`, {
        jobId: job.id,
        jobName: job.name,
        data: job.data,
      });
    } catch (error) {
      this.log.error(`Error processing email job: ${(error as Error).message}`, {
        jobId: job.id,
        jobName: job.name,
        data: job.data,
      });

      throw error;
    }
  }
}

const emailWorker = new EmailWorker();
export default emailWorker;
