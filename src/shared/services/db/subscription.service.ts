import { prisma } from '@config/db';
import type { PaymentProvider, SubscriptionPlan, SubscriptionStatus } from '@root/generated/prisma';

export interface UpsertSubscriptionParams {
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  provider: PaymentProvider;
  transactionId: string;
  receiptData?: string;
  startDate: Date;
  endDate: Date;
  autoRenew?: boolean;
}

export interface BillingEventParams {
  subscriptionId: string;
  type: 'PURCHASE' | 'RENEWAL' | 'CANCELLATION' | 'REFUND';
  provider: PaymentProvider;
  transactionId: string;
  amount: number;
  currency?: string;
  receiptData?: string;
}

function planFeatureFlags(plan: SubscriptionPlan, status: SubscriptionStatus) {
  const isActive = status === 'ACTIVE';
  const isPremium = isActive && (plan === 'MONTHLY' || plan === 'YEARLY');

  return {
    featUnlimitedLikes: isPremium,
    featAdvancedFilters: isPremium,
    featSeeWhoLikedYou: isPremium,
    featBoostsPerMonth: isPremium ? (plan === 'YEARLY' ? 4 : 2) : 0,
  };
}

class SubscriptionService {
  async upsertSubscription(params: UpsertSubscriptionParams) {
    const {
      userId,
      plan,
      status,
      provider,
      transactionId,
      receiptData,
      startDate,
      endDate,
      autoRenew = true,
    } = params;

    const features = planFeatureFlags(plan, status);

    const subscription = await prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        plan,
        status,
        provider,
        transactionId,
        receiptData,
        startDate,
        endDate,
        autoRenew,
        ...features,
      },
      update: {
        plan,
        status,
        provider,
        transactionId,
        receiptData,
        startDate,
        endDate,
        autoRenew,
        ...features,
      },
    });

    return subscription;
  }

  async updateStatus(userId: string, status: SubscriptionStatus, autoRenew?: boolean) {
    const current = await prisma.subscription.findUnique({
      where: { userId },
      select: { plan: true },
    });

    if (!current) throw new Error('SUBSCRIPTION_NOT_FOUND');

    const features = planFeatureFlags(current.plan, status);

    return prisma.subscription.update({
      where: { userId },
      data: {
        status,
        ...(autoRenew !== undefined && { autoRenew }),
        ...features,
      },
    });
  }

  async getByUserId(userId: string) {
    return prisma.subscription.findUnique({
      where: { userId },
      select: {
        id: true,
        plan: true,
        status: true,
        provider: true,
        autoRenew: true,
        startDate: true,
        endDate: true,
        featUnlimitedLikes: true,
        featAdvancedFilters: true,
        featSeeWhoLikedYou: true,
        featBoostsPerMonth: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async getByTransactionId(transactionId: string) {
    return prisma.subscription.findFirst({
      where: { transactionId },
      select: { id: true, userId: true, plan: true, status: true },
    });
  }

  async recordBillingEvent(params: BillingEventParams) {
    return prisma.billingEvent.create({
      data: {
        subscriptionId: params.subscriptionId,
        type: params.type,
        provider: params.provider,
        transactionId: params.transactionId,
        amount: params.amount,
        currency: params.currency ?? 'GBP',
        receiptData: params.receiptData,
      },
    });
  }

  /**
   * Checks whether a specific premium feature is active for a user.
   * Use this as a guard before returning premium-only data.
   */
  async hasFeature(
    userId: string,
    feature: 'featUnlimitedLikes' | 'featAdvancedFilters' | 'featSeeWhoLikedYou',
  ): Promise<boolean> {
    const sub = await prisma.subscription.findUnique({
      where: { userId },
      select: {
        status: true,
        featUnlimitedLikes: true,
        featAdvancedFilters: true,
        featSeeWhoLikedYou: true,
      },
    });

    if (!sub || sub.status !== 'ACTIVE') return false;
    return sub[feature] === true;
  }
}

export const subscriptionService = new SubscriptionService();
