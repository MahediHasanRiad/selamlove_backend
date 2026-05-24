import { BaseCache } from './base.cache';

export interface CachedMessage {
  id: string;
  matchId: string;
  senderId: string;
  content: string;
  type: string;
  mediaUrl: string | null;
  isRead: boolean;
  isDeleted: boolean;
  createdAt: string; // ISO string for serialization
}

export interface CachedConversation {
  matchId: string;
  otherUserId: string;
  otherUserName: string;
  otherUserAvatar: string | null;
  lastMessage: string;
  lastMessageSenderId: string;
  lastMessageAt: string;
  unreadCount: number;
}

const MESSAGE_CACHE_MAX = 100; // max messages per conversation in cache
const MESSAGE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const CONVERSATION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

class ChatCache extends BaseCache {
  constructor() {
    super('ChatCache');
  }

  // ─── Messages ────────────────────────────────────────────

  private messageKey(matchId: string): string {
    return `messages:${matchId}`;
  }

  private conversationKey(userId: string): string {
    return `chatList:${userId}`;
  }

  /**
   * Prepend a message to the conversation cache list (newest first).
   * Trims the list to MESSAGE_CACHE_MAX items.
   */
  async addMessage(message: CachedMessage): Promise<void> {
    try {
      const key = this.messageKey(message.matchId);
      const serialized = JSON.stringify(message);

      await this.client.lPush(key, serialized);
      await this.client.lTrim(key, 0, MESSAGE_CACHE_MAX - 1);
      await this.client.expire(key, MESSAGE_TTL_SECONDS);
    } catch (error) {
      this.log.error(`ChatCache.addMessage error: ${(error as Error).message}`);
    }
  }

  /**
   * Returns a page of messages for a conversation (newest first).
   */
  async getMessages(matchId: string, page: number, limit: number): Promise<CachedMessage[]> {
    try {
      const start = (page - 1) * limit;
      const end = start + limit - 1;
      const raw = await this.client.lRange(this.messageKey(matchId), start, end);
      return raw.map((item) => JSON.parse(item) as CachedMessage);
    } catch (error) {
      this.log.error(`ChatCache.getMessages error: ${(error as Error).message}`);
      return [];
    }
  }

  /**
   * Returns the most recent message for a conversation.
   */
  async getLastMessage(matchId: string): Promise<CachedMessage | null> {
    try {
      const raw = await this.client.lIndex(this.messageKey(matchId), 0);
      return raw ? (JSON.parse(raw) as CachedMessage) : null;
    } catch (error) {
      this.log.error(`ChatCache.getLastMessage error: ${(error as Error).message}`);
      return null;
    }
  }

  /**
   * Soft-deletes a message in the cache by scanning and replacing the entry.
   * Only marks isDeleted=true; content is blanked for privacy.
   */
  async softDeleteMessage(matchId: string, messageId: string): Promise<void> {
    try {
      const key = this.messageKey(matchId);
      const all = await this.client.lRange(key, 0, -1);

      for (let i = 0; i < all.length; i++) {
        const msg = JSON.parse(all[i]) as CachedMessage;
        if (msg.id === messageId) {
          msg.isDeleted = true;
          msg.content = '';
          await this.client.lSet(key, i, JSON.stringify(msg));
          break;
        }
      }
    } catch (error) {
      this.log.error(`ChatCache.softDeleteMessage error: ${(error as Error).message}`);
    }
  }

  /**
   * Marks all unread messages in a conversation as read for a given reader.
   */
  async markMessagesRead(matchId: string, readerId: string): Promise<void> {
    try {
      const key = this.messageKey(matchId);
      const all = await this.client.lRange(key, 0, -1);

      const pipeline = this.client.multi();
      all.forEach((item, i) => {
        const msg = JSON.parse(item) as CachedMessage;
        if (!msg.isRead && msg.senderId !== readerId) {
          msg.isRead = true;
          pipeline.lSet(key, i, JSON.stringify(msg));
        }
      });
      await pipeline.exec();
    } catch (error) {
      this.log.error(`ChatCache.markMessagesRead error: ${(error as Error).message}`);
    }
  }

  // ─── Conversations ────────────────────────────────────────

  /**
   * Upserts a conversation entry in the user's chat list.
   * The chat list is a Redis hash keyed by matchId.
   */
  async updateConversation(userId: string, data: CachedConversation): Promise<void> {
    try {
      const key = this.conversationKey(userId);
      await this.client.hSet(key, data.matchId, JSON.stringify(data));
      await this.client.expire(key, CONVERSATION_TTL_SECONDS);
    } catch (error) {
      this.log.error(`ChatCache.updateConversation error: ${(error as Error).message}`);
    }
  }

  /**
   * Returns all conversations for a user sorted by lastMessageAt descending.
   */
  async getConversations(userId: string): Promise<CachedConversation[]> {
    try {
      const key = this.conversationKey(userId);
      const raw = await this.client.hGetAll(key);

      const conversations = Object.values(raw).map(
        (item) => JSON.parse(item) as CachedConversation,
      );

      return conversations.sort(
        (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
      );
    } catch (error) {
      this.log.error(`ChatCache.getConversations error: ${(error as Error).message}`);
      return [];
    }
  }

  /**
   * Increments unread count for a user's conversation entry.
   */
  async incrementUnread(userId: string, matchId: string): Promise<void> {
    try {
      const key = this.conversationKey(userId);
      const raw = await this.client.hGet(key, matchId);
      if (!raw) return;

      const convo = JSON.parse(raw) as CachedConversation;
      convo.unreadCount = (convo.unreadCount ?? 0) + 1;
      await this.client.hSet(key, matchId, JSON.stringify(convo));
    } catch (error) {
      this.log.error(`ChatCache.incrementUnread error: ${(error as Error).message}`);
    }
  }

  /**
   * Resets unread count to 0 when the user reads a conversation.
   */
  async resetUnread(userId: string, matchId: string): Promise<void> {
    try {
      const key = this.conversationKey(userId);
      const raw = await this.client.hGet(key, matchId);
      if (!raw) return;

      const convo = JSON.parse(raw) as CachedConversation;
      convo.unreadCount = 0;
      await this.client.hSet(key, matchId, JSON.stringify(convo));
    } catch (error) {
      this.log.error(`ChatCache.resetUnread error: ${(error as Error).message}`);
    }
  }

  /**
   * Removes a conversation entry (on unmatch).
   */
  async deleteConversation(userId: string, matchId: string): Promise<void> {
    try {
      await this.client.hDel(this.conversationKey(userId), matchId);
    } catch (error) {
      this.log.error(`ChatCache.deleteConversation error: ${(error as Error).message}`);
    }
  }

  /**
   * Removes the full message list for a conversation (on unmatch).
   */
  async deleteMessages(matchId: string): Promise<void> {
    try {
      await this.client.del(this.messageKey(matchId));
    } catch (error) {
      this.log.error(`ChatCache.deleteMessages error: ${(error as Error).message}`);
    }
  }
}

export const chatCache = new ChatCache();
