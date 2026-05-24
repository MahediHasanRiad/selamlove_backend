import { config } from '@config/config';
import type { Logger } from '@config/logger';
import { chatService } from '@service/db/chat.service';
import { matchService } from '@service/db/match.service';
import { chatCache } from '@service/redis/chat.cache';
import type { Job } from 'bullmq';
import type { MessageType } from '@root/generated/prisma';

class ChatWorker {
  private readonly log: Logger;

  constructor() {
    this.log = config.logger;
  }

  async persistMessage(job: Job): Promise<void> {
    const { id, matchId, senderId, content, type, mediaUrl } = job.data as {
      id: string;
      matchId: string;
      senderId: string;
      content: string;
      type?: MessageType;
      mediaUrl?: string;
    };

    try {
      await chatService.persistMessage({ id, matchId, senderId, content, type, mediaUrl });
      await matchService.onMessageSent(matchId, senderId);
      await job.updateProgress(100);
      this.log.info(`[ChatWorker] Message ${id} persisted`, { matchId });
    } catch (error) {
      this.log.error(`[ChatWorker] persistMessage failed: ${(error as Error).message}`, {
        jobId: job.id,
        messageId: id,
      });
      throw error;
    }
  }

  async markRead(job: Job): Promise<void> {
    const { matchId, readerId } = job.data as { matchId: string; readerId: string };

    try {
      await chatService.markRead(matchId, readerId);
      await matchService.markRead(matchId, readerId);
      await chatCache.markMessagesRead(matchId, readerId);
      await chatCache.resetUnread(readerId, matchId);
      await job.updateProgress(100);
      this.log.info(`[ChatWorker] Marked read for match ${matchId} by ${readerId}`);
    } catch (error) {
      this.log.error(`[ChatWorker] markRead failed: ${(error as Error).message}`, {
        jobId: job.id,
        matchId,
      });
      throw error;
    }
  }

  async deleteMessage(job: Job): Promise<void> {
    const { messageId, requesterId, matchId } = job.data as {
      messageId: string;
      requesterId: string;
      matchId: string;
    };

    try {
      await chatService.softDeleteMessage(messageId, requesterId);
      await chatCache.softDeleteMessage(matchId, messageId);
      await job.updateProgress(100);
      this.log.info(`[ChatWorker] Message ${messageId} soft-deleted`);
    } catch (error) {
      const msg = (error as Error).message;
      // Non-retryable errors — log and swallow so BullMQ doesn't retry infinitely
      if (msg === 'MESSAGE_NOT_FOUND' || msg === 'NOT_MESSAGE_OWNER') {
        this.log.warn(`[ChatWorker] deleteMessage skipped: ${msg}`);
        return;
      }
      this.log.error(`[ChatWorker] deleteMessage failed: ${msg}`, { jobId: job.id });
      throw error;
    }
  }
}

const chatWorker = new ChatWorker();
export default chatWorker;
