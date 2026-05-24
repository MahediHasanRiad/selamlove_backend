import { z } from 'zod';

export const adminReviewReportSchema = z.object({
  status: z.enum(['REVIEWED', 'RESOLVED', 'DISMISSED']),
  note: z.string().min(1).max(500).optional(),
});

export type AdminReviewReportInput = z.infer<typeof adminReviewReportSchema>;
