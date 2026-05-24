import { prisma } from '@config/db';
import type { NotificationType } from '@root/generated/prisma';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  dataJson: string | null;
  fromUserId: string | null;
  fromName: string | null;
  fromAvatarUrl: string | null;
  isRead: boolean;
  isSent: boolean;
  createdAt: Date;
}

type NotificationData = {
  fromUserId?: string;
};

class NotificationService {
  async getNotifications(
    userId: string,
    limit: number,
    cursor?: string,
    onlyUnread?: boolean,
  ): Promise<{ notifications: NotificationItem[]; nextCursor: string | null }> {
    const notifications = await prisma.notification.findMany({
      where: {
        userId,
        ...(onlyUnread ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor
        ? {
            skip: 1,
            cursor: { id: cursor },
          }
        : {}),
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        dataJson: true,
        isRead: true,
        isSent: true,
        createdAt: true,
      },
    });

    const hasMore = notifications.length > limit;
    const items = hasMore ? notifications.slice(0, limit) : notifications;
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    const fromUserIds = [
      ...new Set(
        items
          .map((item) => this.parseDataJson(item.dataJson).fromUserId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const profiles = fromUserIds.length
      ? await prisma.profile.findMany({
          where: { userId: { in: fromUserIds } },
          select: { userId: true, name: true, avatarUrl: true },
        })
      : [];

    const profileByUserId = new Map(profiles.map((profile) => [profile.userId, profile]));
    const enrichedItems = items.map((item) => {
      const fromUserId = this.parseDataJson(item.dataJson).fromUserId ?? null;
      const fromProfile = fromUserId ? profileByUserId.get(fromUserId) : null;

      return {
        ...item,
        fromUserId,
        fromName: fromProfile?.name ?? null,
        fromAvatarUrl: fromProfile?.avatarUrl ?? null,
      };
    });

    return { notifications: enrichedItems, nextCursor };
  }

  private parseDataJson(dataJson: string | null): NotificationData {
    if (!dataJson) return {};

    try {
      const parsed = JSON.parse(dataJson) as NotificationData;
      return typeof parsed.fromUserId === 'string' ? { fromUserId: parsed.fromUserId } : {};
    } catch {
      return {};
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({ where: { userId, isRead: false } });
  }

  async markRead(userId: string, notificationId: string): Promise<boolean> {
    const result = await prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
    return result.count > 0;
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return result.count;
  }

  async deleteOne(userId: string, notificationId: string): Promise<boolean> {
    const result = await prisma.notification.deleteMany({
      where: { id: notificationId, userId },
    });
    return result.count > 0;
  }

  async deleteAll(userId: string, onlyRead?: boolean): Promise<number> {
    const result = await prisma.notification.deleteMany({
      where: {
        userId,
        ...(onlyRead ? { isRead: true } : {}),
      },
    });
    return result.count;
  }
}

export const notificationService = new NotificationService();
