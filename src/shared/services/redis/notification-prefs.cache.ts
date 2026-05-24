import { BaseCache } from './base.cache';

export type NotifPrefs = {
  pushNewMatches: boolean;
  pushMessages: boolean;
  pushProfileLikes: boolean;
  emailSecurityAlerts: boolean;
  emailNewMatches: boolean;
  emailMessages: boolean;
};

const TTL = 60 * 60 * 24; // 24 hours
const cacheKey = (userId: string) => `notif_prefs:${userId}`;

class NotificationPrefsCache extends BaseCache {
  constructor() {
    super('NotificationPrefsCache');
  }

  public async get(userId: string): Promise<NotifPrefs | null> {
    try {
      const data = await this.client.get(cacheKey(userId));
      if (!data) return null;
      return JSON.parse(data) as NotifPrefs;
    } catch (error) {
      this.log.error('Error getting notification prefs from cache', error);
      return null;
    }
  }

  public async set(userId: string, prefs: NotifPrefs): Promise<void> {
    try {
      await this.client.set(cacheKey(userId), JSON.stringify(prefs), { EX: TTL });
      this.log.info(`Notification prefs cached → ${cacheKey(userId)}`);
    } catch (error) {
      this.log.error('Error saving notification prefs to cache', error);
    }
  }

  public async del(userId: string): Promise<void> {
    try {
      await this.client.del(cacheKey(userId));
      this.log.info(`Notification prefs cache deleted → ${cacheKey(userId)}`);
    } catch (error) {
      this.log.error('Error deleting notification prefs cache', error);
    }
  }
}

export const notificationPrefsCache = new NotificationPrefsCache();
