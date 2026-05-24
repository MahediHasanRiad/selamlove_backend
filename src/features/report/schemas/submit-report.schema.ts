import { z } from 'zod';

export const submitReportSchema = z
  .object({
    reportedId: z.string().uuid(),
    type: z.enum(['REPORT', 'BLOCK']),
    reason: z.enum(
      ['SPAM', 'HARASSMENT', 'FAKE_PROFILE', 'INAPPROPRIATE_CONTENT', 'UNDERAGE', 'OTHER'],
      {
        message:
          'Invalid reason. Must be one of: SPAM, HARASSMENT, FAKE_PROFILE, INAPPROPRIATE_CONTENT, UNDERAGE, OTHER',
      },
    ),
    description: z.string().min(1).max(1000).optional(),
  })
  .refine((data) => data.type !== 'REPORT' || !!data.reason, {
    message: 'Reason is required when submitting a report',
    path: ['reason'],
  });

export type SubmitReportInput = z.infer<typeof submitReportSchema>;
