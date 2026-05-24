import { z } from 'zod';

export const reviewKycSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    rejectionReason: z.string().min(5).max(500).optional(),
  })
  .refine((data) => data.action !== 'reject' || !!data.rejectionReason, {
    message: 'Rejection reason is required when rejecting a KYC application',
    path: ['rejectionReason'],
  });

export type ReviewKycInput = z.infer<typeof reviewKycSchema>;
