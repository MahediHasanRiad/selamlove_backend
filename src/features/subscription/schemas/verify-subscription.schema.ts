import { z } from 'zod';

export const verifyAppleSchema = z.object({
  provider: z.literal('APPLE'),
  receipt: z.string().min(1, 'Receipt is required'),
});

export const verifyGoogleSchema = z.object({
  provider: z.literal('GOOGLE'),
  purchaseToken: z.string().min(1, 'Purchase token is required'),
  productId: z.string().min(1, 'Product ID is required'),
});

export const verifySubscriptionSchema = z.discriminatedUnion('provider', [
  verifyAppleSchema,
  verifyGoogleSchema,
]);

export type VerifySubscriptionInput = z.infer<typeof verifySubscriptionSchema>;
