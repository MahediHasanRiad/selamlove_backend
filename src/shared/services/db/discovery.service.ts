import { prisma } from '@config/db';
import type { Prisma } from '@root/generated/prisma';
import type { Ethnicity, Gender, SwipeAction, VisibilityMode } from '@root/generated/prisma';

export interface DiscoveryFilters {
  prefAgeMin?: number;
  prefAgeMax?: number;
  prefGenders?: Gender;
  prefEthnicities?: Ethnicity;
  // Accept either a single country string or an array of country strings
  prefCountries?: string | string[];
  prefMaxDistanceKm?: number;
  prefOnlyVerified?: boolean;
}

export interface DiscoveryProfile {
  id: string;
  userId: string;
  name: string;
  avatarUrl: string | null;
  dateOfBirth: Date | null;
  gender: Gender | null;
  bio: string | null;
  interests: string[];
  height: number | null;
  heightUnit: string;
  ethnicity: Ethnicity | null;
  religion: string | null;
  languages: string | null;
  education: string | null;
  profession: string | null;
  relationshipIntent: string | null;
  city: string | null;
  country: string | null;
  isVerifiedBadge: boolean;
  kycStatus: string;
}

const PROFILE_SELECT = {
  id: true,
  userId: true,
  name: true,
  avatarUrl: true,
  dateOfBirth: true,
  gender: true,
  bio: true,
  interests: true,
  height: true,
  heightUnit: true,
  ethnicity: true,
  religion: true,
  languages: true,
  education: true,
  profession: true,
  relationshipIntent: true,
  city: true,
  country: true,
  isVerifiedBadge: true,
  user: {
    select: {
      kycStatus: true,
      isActive: true,
    },
  },
} as const;

class DiscoveryService {
  /**
   * Returns paginated profiles for the discovery feed, respecting user preferences
   * and excluding blocked/swiped profiles.
   */
  async getDiscoveryFeed(
    userId: string,
    filters: DiscoveryFilters,
    cursor?: string,
    limit = 20,
  ): Promise<{ profiles: DiscoveryProfile[]; nextCursor: string | null }> {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      select: {
        prefAgeMin: true,
        prefAgeMax: true,
        prefGenders: true,
        prefEthnicities: true,
        prefCountries: true,
        prefOnlyVerified: true,
      },
    });

    // Merge stored prefs with any runtime filter overrides
    const ageMin = filters.prefAgeMin ?? profile?.prefAgeMin ?? 18;
    const ageMax = filters.prefAgeMax ?? profile?.prefAgeMax ?? 60;
    const gender = filters.prefGenders ?? profile?.prefGenders ?? null;
    const ethnicity = filters.prefEthnicities ?? profile?.prefEthnicities ?? null;
    // Normalize countries to an array. `filters.prefCountries` may be a string
    // (single-country filter) or an array coming from older callers.
    const normalizeCountries = (val: string | string[] | undefined): string[] => {
      if (typeof val === 'string') return [val];
      if (Array.isArray(val) && val.length > 0) return val;
      return [];
    };
    const countries =
      normalizeCountries(filters.prefCountries).length > 0
        ? normalizeCountries(filters.prefCountries)
        : normalizeCountries(profile?.prefCountries);
    const onlyVerified = filters.prefOnlyVerified ?? profile?.prefOnlyVerified ?? false;

    const minDob = new Date();
    minDob.setFullYear(minDob.getFullYear() - ageMax);
    const maxDob = new Date();
    maxDob.setFullYear(maxDob.getFullYear() - ageMin);

    // Collect all user IDs to exclude from the feed
    const [swipedIds, blockedIds, blockedByIds] = await Promise.all([
      prisma.swipe
        .findMany({ where: { fromUserId: userId }, select: { toUserId: true } })
        .then((rows) => rows.map((r) => r.toUserId)),
      prisma.report
        .findMany({
          where: { reporterId: userId, type: 'BLOCK' },
          select: { reportedId: true },
        })
        .then((rows) => rows.map((r) => r.reportedId)),
      prisma.report
        .findMany({
          where: { reportedId: userId, type: 'BLOCK' },
          select: { reporterId: true },
        })
        .then((rows) => rows.map((r) => r.reporterId)),
    ]);

    const excludeUserIds = [...new Set([userId, ...swipedIds, ...blockedIds, ...blockedByIds])];

    const where: Prisma.ProfileWhereInput = {
      userId: { notIn: excludeUserIds },
      onboardingComplete: true,
      visibilityMode: { not: 'HIDDEN' as VisibilityMode },
      ...(gender && { gender }),
      ...(ethnicity && { ethnicity }),
      ...(countries.length > 0 && {
        country: {
          in: countries,
          mode: 'insensitive',
        },
      }),
      ...(onlyVerified && { isVerifiedBadge: true }),
      dateOfBirth: { gte: minDob, lte: maxDob },
      user: { isActive: true },
      ...(cursor && { id: { lt: cursor } }),
    };

    const rows = await prisma.profile.findMany({
      where,
      select: PROFILE_SELECT,
      orderBy: [{ isVerifiedBadge: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const profiles = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? profiles[profiles.length - 1].id : null;

    return {
      profiles: profiles.map((p) => ({
        id: p.id,
        userId: p.userId,
        name: p.name,
        avatarUrl: p.avatarUrl,
        dateOfBirth: p.dateOfBirth,
        gender: p.gender,
        bio: p.bio,
        interests: p.interests,
        height: p.height,
        heightUnit: p.heightUnit,
        ethnicity: p.ethnicity,
        religion: p.religion,
        languages: p.languages,
        education: p.education,
        profession: p.profession,
        relationshipIntent: p.relationshipIntent,
        city: p.city,
        country: p.country,
        isVerifiedBadge: p.isVerifiedBadge,
        kycStatus: p.user.kycStatus,
      })),
      nextCursor,
    };
  }

  /**
   * Records a swipe. Returns the match ID when the swipe creates or finds a mutual match.
   */
  async recordSwipe(
    fromUserId: string,
    toUserId: string,
    action: SwipeAction,
  ): Promise<{ matchId: string | null; isNewMatch: boolean }> {
    await prisma.swipe.upsert({
      where: { fromUserId_toUserId: { fromUserId, toUserId } },
      create: { fromUserId, toUserId, action },
      update: { action },
    });

    if (action === 'PASS') {
      return { matchId: null, isNewMatch: false };
    }

    // Check if the other person already liked / superliked back
    const reverseSwipe = await prisma.swipe.findUnique({
      where: { fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId } },
      select: { action: true },
    });

    const isMutual = reverseSwipe?.action === 'LIKE' || reverseSwipe?.action === 'SUPERLIKE';
    if (!isMutual) {
      return { matchId: null, isNewMatch: false };
    }

    // Avoid duplicate matches
    const existingMatch = await this.findExistingMatch(fromUserId, toUserId);
    if (existingMatch) {
      return { matchId: existingMatch.id, isNewMatch: false };
    }

    const match = await prisma.match.create({
      data: {
        users: {
          create: [{ userId: fromUserId }, { userId: toUserId }],
        },
      },
    });

    return { matchId: match.id, isNewMatch: true };
  }

  private async findExistingMatch(
    userAId: string,
    userBId: string,
  ): Promise<{ id: string } | null> {
    const match = await prisma.match.findFirst({
      where: {
        isActive: true,
        users: { every: { userId: { in: [userAId, userBId] } } },
      },
      select: { id: true },
    });
    return match;
  }

  /**
   * Returns profiles that liked or superliked the requesting user (premium feature).
   */
  async getWhoLikedMe(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ profiles: DiscoveryProfile[]; total: number }> {
    const skip = (page - 1) * limit;

    const [swipes, total] = await Promise.all([
      prisma.swipe.findMany({
        where: { toUserId: userId, action: { in: ['LIKE', 'SUPERLIKE'] } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          action: true,
          fromUser: { select: { profile: { select: PROFILE_SELECT } } },
        },
      }),
      prisma.swipe.count({
        where: { toUserId: userId, action: { in: ['LIKE', 'SUPERLIKE'] } },
      }),
    ]);

    const profiles = swipes
      .map((s) => s.fromUser.profile)
      .filter(Boolean)
      .map((p) => ({
        id: p!.id,
        userId: p!.userId,
        name: p!.name,
        avatarUrl: p!.avatarUrl,
        dateOfBirth: p!.dateOfBirth,
        gender: p!.gender,
        bio: p!.bio,
        interests: p!.interests,
        height: p!.height,
        heightUnit: p!.heightUnit,
        ethnicity: p!.ethnicity,
        religion: p!.religion,
        languages: p!.languages,
        education: p!.education,
        profession: p!.profession,
        relationshipIntent: p!.relationshipIntent,
        city: p!.city,
        country: p!.country,
        isVerifiedBadge: p!.isVerifiedBadge,
        kycStatus: p!.user.kycStatus,
      }));

    return { profiles, total };
  }

  /**
   * Returns today's swipe count for a user (used to enforce free-tier limits).
   */
  async getDailySwipeCount(userId: string): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    return prisma.swipe.count({
      where: {
        fromUserId: userId,
        action: { in: ['LIKE', 'SUPERLIKE'] },
        createdAt: { gte: startOfDay },
      },
    });
  }
}

export const discoveryService = new DiscoveryService();
