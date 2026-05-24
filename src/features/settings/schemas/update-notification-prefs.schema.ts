import { z } from 'zod';

export const updateNotificationPrefsSchema = z
  .object({
    pushNewMatches: z.boolean().optional(),
    pushMessages: z.boolean().optional(),
    pushProfileLikes: z.boolean().optional(),
    emailSecurityAlerts: z.boolean().optional(),
    emailNewMatches: z.boolean().optional(),
    emailMessages: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: `At least one field must be provided for update: pushNewMatches, pushMessages, pushProfileLikes, emailSecurityAlerts, emailNewMatches, emailMessages`,
  });

export type UpdateNotificationPrefsInput = z.infer<typeof updateNotificationPrefsSchema>;
