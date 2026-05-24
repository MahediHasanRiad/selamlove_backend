import { prisma } from '@config/db';
import type { Prisma } from '@root/generated/prisma';

class ProfileService {
  public getFullProfile(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      omit: {
        password: true,
        emailVerifyToken: true,
        emailVerifyExpiry: true,
        passwordResetToken: true,
        passwordResetExpiry: true,
        fcmToken: true,
      },
      include: {
        profile: true,
        subscription: {
          select: {
            plan: true,
            status: true,
            featUnlimitedLikes: true,
            featAdvancedFilters: true,
            featSeeWhoLikedYou: true,
            featBoostsPerMonth: true,
            endDate: true,
          },
        },
        kycVerification: {
          select: {
            status: true,
            submittedAt: true,
            reviewedAt: true,
            rejectionReason: true,
          },
        },
      },
    });
  }

  public async updateProfile(userId: string, data: Prisma.ProfileUncheckedUpdateInput) {
    const updated = await prisma.profile.update({
      where: { userId },
      data,
    });

    // Recompute onboarding state after every update
    const completeness = this.computeCompleteness(updated);
    const onboardingComplete =
      !!updated.name &&
      !!updated.dateOfBirth &&
      !!updated.gender &&
      !!updated.bio &&
      !!updated.country;

    if (
      updated.profileCompleteness !== completeness ||
      updated.onboardingComplete !== onboardingComplete
    ) {
      return prisma.profile.update({
        where: { userId },
        data: { profileCompleteness: completeness, onboardingComplete },
      });
    }

    return updated;
  }

  private computeCompleteness(profile: {
    name: string;
    dateOfBirth: Date | null;
    gender: string | null;
    bio: string | null;
    avatarUrl: string | null;
    interests: string[];
    height: number | null;
    education: string | null;
    profession: string | null;
    country: string | null;
    ethnicity: string | null;
    languages: string | null;
    relationshipIntent: string | null;
  }): number {
    const checks = [
      !!profile.name,
      !!profile.dateOfBirth,
      !!profile.gender,
      !!profile.bio,
      !!profile.avatarUrl,
      profile.interests.length > 0,
      !!profile.height,
      !!profile.education,
      !!profile.profession,
      !!profile.country,
      !!profile.ethnicity,
      !!profile.languages,
      !!profile.relationshipIntent,
    ];
    const filled = checks.filter(Boolean).length;
    return Math.round((filled / checks.length) * 100);
  }

  public updateAvatar(userId: string, avatarUrl: string, avatarId: string) {
    return prisma.profile.update({
      where: { userId },
      data: { avatarUrl, avatarId },
    });
  }
}

export const profileService = new ProfileService();
