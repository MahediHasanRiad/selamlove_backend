import { BaseCache } from '@service/redis/base.cache';

/**
 * Presence cache design:
 *   presence:user:{userId}   → Redis SET of active socketIds
 *   presence:socket:{socketId} → Redis STRING of userId  (reverse lookup)
 *
 * Both keys use short TTLs and are refreshed on heartbeat / new connections.
 * On disconnect the socket entry is removed; if the SET becomes empty the user
 * is considered offline and all interested parties are notified.
 */

const USER_TTL = 60 * 60 * 2; // 2 hours — refreshed on activity
const SOCKET_TTL = 60 * 60 * 2;

class PresenceCache extends BaseCache {
  constructor() {
    super('PresenceCache');
  }

  private userKey(userId: string): string {
    return `presence:user:${userId}`;
  }

  private socketKey(socketId: string): string {
    return `presence:socket:${socketId}`;
  }

  /** Called when a socket connects and identifies itself. */
  async addSocket(userId: string, socketId: string): Promise<void> {
    try {
      await this.client.sAdd(this.userKey(userId), socketId);
      await this.client.expire(this.userKey(userId), USER_TTL);
      await this.client.set(this.socketKey(socketId), userId, { EX: SOCKET_TTL });
    } catch (error) {
      this.log.error(`PresenceCache.addSocket error: ${(error as Error).message}`);
    }
  }

  /** Called when a socket disconnects. Returns true if user is now fully offline. */
  async removeSocket(socketId: string): Promise<{ userId: string | null; isOffline: boolean }> {
    try {
      const userId = await this.client.get(this.socketKey(socketId));
      if (!userId) return { userId: null, isOffline: false };

      await this.client.del(this.socketKey(socketId));
      await this.client.sRem(this.userKey(userId), socketId);

      const remaining = await this.client.sCard(this.userKey(userId));
      if (remaining === 0) {
        await this.client.del(this.userKey(userId));
      }

      return { userId, isOffline: remaining === 0 };
    } catch (error) {
      this.log.error(`PresenceCache.removeSocket error: ${(error as Error).message}`);
      return { userId: null, isOffline: false };
    }
  }

  /** Returns all socket IDs for a user (supports multi-device). */
  async getSocketIds(userId: string): Promise<string[]> {
    try {
      return await this.client.sMembers(this.userKey(userId));
    } catch (error) {
      this.log.error(`PresenceCache.getSocketIds error: ${(error as Error).message}`);
      return [];
    }
  }

  /** Returns true if the user has any active socket connections. */
  async isOnline(userId: string): Promise<boolean> {
    try {
      const count = await this.client.sCard(this.userKey(userId));
      return count > 0;
    } catch (error) {
      this.log.error(`PresenceCache.isOnline error: ${(error as Error).message}`);
      return false;
    }
  }

  /** Batch-checks online status for multiple users in parallel. */
  async isOnlineBatch(userIds: string[]): Promise<Record<string, boolean>> {
    if (userIds.length === 0) return {};
    try {
      const results = await Promise.all(
        userIds.map(async (id) => ({
          id,
          online: (await this.client.sCard(this.userKey(id))) > 0,
        })),
      );
      return Object.fromEntries(results.map(({ id, online }) => [id, online]));
    } catch (error) {
      this.log.error(`PresenceCache.isOnlineBatch error: ${(error as Error).message}`);
      return Object.fromEntries(userIds.map((id) => [id, false]));
    }
  }

  /** Resolves the userId from a socketId. */
  async getUserIdBySocket(socketId: string): Promise<string | null> {
    try {
      return await this.client.get(this.socketKey(socketId));
    } catch (error) {
      this.log.error(`PresenceCache.getUserIdBySocket error: ${(error as Error).message}`);
      return null;
    }
  }
}

export const presenceCache = new PresenceCache();
