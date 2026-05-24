import { faker } from '@faker-js/faker';
import { PaymentProvider, SubscriptionPlan, SubscriptionStatus } from '../generated/prisma';
import type { SeedTask } from './types';
import { DEMO_EMAIL_DOMAIN, DEMO_FEMALE_EMAILS, DEMO_MALE_EMAILS } from './users.seeder';

type SubscriptionTier = 'FREE' | 'MONTHLY' | 'YEARLY';

// Assign a subscription tier per user (by index in combined female+male array)
// females[0..9], males[0..9] → combined index 0..19
const TIER_MAP: SubscriptionTier[] = [
  'MONTHLY', // tigist
  'FREE', // meron
  'YEARLY', // hana
  'FREE', // selam
  'MONTHLY', // eden
  'FREE', // ruth
  'MONTHLY', // sara
  'FREE', // liya
  'YEARLY', // bethlehem
  'FREE', // mahlet

  'YEARLY', // dawit
  'MONTHLY', // abel
  'FREE', // samuel
  'MONTHLY', // yonas
  'FREE', // daniel
  'YEARLY', // bereket
  'FREE', // natnael
  'MONTHLY', // biruk
  'FREE', // solomon
  'MONTHLY', // mikias
];

const TIER_FEATURES: Record<
  SubscriptionTier,
  {
    plan: SubscriptionPlan;
    featUnlimitedLikes: boolean;
    featAdvancedFilters: boolean;
    featSeeWhoLikedYou: boolean;
    featBoostsPerMonth: number;
  }
> = {
  FREE: {
    plan: SubscriptionPlan.FREE,
    featUnlimitedLikes: false,
    featAdvancedFilters: false,
    featSeeWhoLikedYou: false,
    featBoostsPerMonth: 0,
  },
  MONTHLY: {
    plan: SubscriptionPlan.MONTHLY,
    featUnlimitedLikes: true,
    featAdvancedFilters: true,
    featSeeWhoLikedYou: true,
    featBoostsPerMonth: 1,
  },
  YEARLY: {
    plan: SubscriptionPlan.YEARLY,
    featUnlimitedLikes: true,
    featAdvancedFilters: true,
    featSeeWhoLikedYou: true,
    featBoostsPerMonth: 3,
  },
};

export const subscriptionsSeeder: SeedTask = {
  name: 'demo-subscriptions',
  run: async ({ prisma }) => {
    const allEmails = [...DEMO_FEMALE_EMAILS, ...DEMO_MALE_EMAILS];

    const existing = await prisma.subscription.count({
      where: { user: { email: { endsWith: DEMO_EMAIL_DOMAIN } } },
    });
    if (existing > 0) return;

    faker.seed(42);

    const users = await prisma.user.findMany({
      where: { email: { in: allEmails } },
      select: { id: true, email: true },
    });
    const emailToId = new Map(users.map((u) => [u.email, u.id]));

    for (let i = 0; i < allEmails.length; i++) {
      const email = allEmails[i];
      const userId = emailToId.get(email);
      if (!userId) continue;

      const tier = TIER_MAP[i] ?? 'FREE';
      const features = TIER_FEATURES[tier];

      let startDate: Date | null = null;
      let endDate: Date | null = null;
      const status = SubscriptionStatus.ACTIVE;
      let provider: PaymentProvider = PaymentProvider.NONE;

      if (tier !== 'FREE') {
        startDate = faker.date.recent({ days: 60 });
        const durationDays = tier === 'MONTHLY' ? 30 : 365;
        endDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
        provider = faker.helpers.arrayElement([
          PaymentProvider.STRIPE,
          PaymentProvider.APPLE,
          PaymentProvider.GOOGLE,
        ]);
      }

      await prisma.subscription.create({
        data: {
          userId,
          plan: features.plan,
          status,
          provider,
          autoRenew: tier !== 'FREE',
          startDate,
          endDate,
          featUnlimitedLikes: features.featUnlimitedLikes,
          featAdvancedFilters: features.featAdvancedFilters,
          featSeeWhoLikedYou: features.featSeeWhoLikedYou,
          featBoostsPerMonth: features.featBoostsPerMonth,
        },
      });

      // Add a billing event for paid tiers
      if (tier !== 'FREE' && startDate) {
        const sub = await prisma.subscription.findUnique({ where: { userId } });
        if (sub) {
          await prisma.billingEvent.create({
            data: {
              subscriptionId: sub.id,
              type: 'PURCHASE',
              provider,
              transactionId: faker.string.uuid(),
              amount: tier === 'MONTHLY' ? 9.99 : 79.99,
              currency: 'GBP',
              createdAt: startDate,
            },
          });
        }
      }
    }
  },
};
