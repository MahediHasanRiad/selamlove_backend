import { prisma } from '@config/db';

export interface MatchListItem {
  matchId: string;
  matchedAt: Date;
  lastMessageAt: Date | null;
  unreadCount: number;
  otherUser: {
    userId: string;
    name: string;
    avatarUrl: string | null;
    isVerifiedBadge: boolean;
  };
  lastMessage: {
    id: string;
    content: string;
    senderId: string;
    createdAt: Date;
    isDeleted: boolean;
  } | null;
}

export interface MatchDetail {
  matchId: string;
  matchedAt: Date;
  otherUser: {
    userId: string;
    name: string;
    avatarUrl: string | null;
    bio: string | null;
    isVerifiedBadge: boolean;
    city: string | null;
    country: string | null;
    interests: string[];
  };
}

class MatchService {
  async getMatches(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ matches: MatchListItem[]; total: number }> {
    const skip = (page - 1) * limit;

    const [matchUsers, total] = await Promise.all([
      prisma.matchUser.findMany({
        where: { userId, match: { isActive: true } },
        orderBy: { match: { lastMessageAt: 'desc' } },
        skip,
        take: limit,
        select: {
          unreadCount: true,
          match: {
            select: {
              id: true,
              matchedAt: true,
              lastMessageAt: true,
              users: {
                where: { userId: { not: userId } },
                select: {
                  user: {
                    select: {
                      id: true,
                      profile: {
                        select: {
                          name: true,
                          avatarUrl: true,
                          isVerifiedBadge: true,
                        },
                      },
                    },
                  },
                },
              },
              messages: {
                where: { isDeleted: false },
                orderBy: { createdAt: 'desc' },
                take: 1,
                select: {
                  id: true,
                  content: true,
                  senderId: true,
                  createdAt: true,
                  isDeleted: true,
                },
              },
            },
          },
        },
      }),
      prisma.matchUser.count({
        where: { userId, match: { isActive: true } },
      }),
    ]);

    const matches: MatchListItem[] = matchUsers.flatMap((mu) => {
      const otherMatchUser = mu.match.users[0];
      if (!otherMatchUser) return [];

      const item: MatchListItem = {
        matchId: mu.match.id,
        matchedAt: mu.match.matchedAt,
        lastMessageAt: mu.match.lastMessageAt,
        unreadCount: mu.unreadCount,
        otherUser: {
          userId: otherMatchUser.user.id,
          name: otherMatchUser.user.profile?.name ?? '',
          avatarUrl: otherMatchUser.user.profile?.avatarUrl ?? null,
          isVerifiedBadge: otherMatchUser.user.profile?.isVerifiedBadge ?? false,
        },
        lastMessage: mu.match.messages[0] ?? null,
      };
      return [item];
    });

    return { matches, total };
  }

  async getMatchDetail(matchId: string, userId: string): Promise<MatchDetail | null> {
    const matchUser = await prisma.matchUser.findUnique({
      where: { matchId_userId: { matchId, userId } },
      select: {
        match: {
          select: {
            id: true,
            isActive: true,
            matchedAt: true,
            users: {
              where: { userId: { not: userId } },
              select: {
                user: {
                  select: {
                    id: true,
                    profile: {
                      select: {
                        name: true,
                        avatarUrl: true,
                        bio: true,
                        isVerifiedBadge: true,
                        city: true,
                        country: true,
                        interests: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!matchUser || !matchUser.match.isActive) return null;

    const otherMatchUser = matchUser.match.users[0];
    if (!otherMatchUser) return null;

    return {
      matchId: matchUser.match.id,
      matchedAt: matchUser.match.matchedAt,
      otherUser: {
        userId: otherMatchUser.user.id,
        name: otherMatchUser.user.profile?.name ?? '',
        avatarUrl: otherMatchUser.user.profile?.avatarUrl ?? null,
        bio: otherMatchUser.user.profile?.bio ?? null,
        isVerifiedBadge: otherMatchUser.user.profile?.isVerifiedBadge ?? false,
        city: otherMatchUser.user.profile?.city ?? null,
        country: otherMatchUser.user.profile?.country ?? null,
        interests: otherMatchUser.user.profile?.interests ?? [],
      },
    };
  }

  async unmatch(matchId: string, userId: string): Promise<void> {
    // Verify requester is a participant
    const participant = await prisma.matchUser.findUnique({
      where: { matchId_userId: { matchId, userId } },
      select: { matchId: true },
    });

    if (!participant) {
      throw new Error('MATCH_NOT_FOUND');
    }

    await prisma.match.update({
      where: { id: matchId },
      data: { isActive: false },
    });
  }

  /**
   * Increments unread count for all participants except the sender,
   * and updates lastMessageAt on the match.
   */
  async onMessageSent(matchId: string, senderId: string): Promise<void> {
    await prisma.$transaction([
      prisma.match.update({
        where: { id: matchId },
        data: { lastMessageAt: new Date() },
      }),
      prisma.matchUser.updateMany({
        where: { matchId, userId: { not: senderId } },
        data: { unreadCount: { increment: 1 } },
      }),
    ]);
  }

  /**
   * Resets unread count for the reading user.
   */
  async markRead(matchId: string, userId: string): Promise<void> {
    await prisma.matchUser.updateMany({
      where: { matchId, userId },
      data: { unreadCount: 0 },
    });
  }

  /**
   * Verifies userId is a participant of the match. Used by socket auth.
   */
  async isParticipant(matchId: string, userId: string): Promise<boolean> {
    const row = await prisma.matchUser.findUnique({
      where: { matchId_userId: { matchId, userId } },
      select: { matchId: true },
    });
    return row !== null;
  }
}

export const matchService = new MatchService();
