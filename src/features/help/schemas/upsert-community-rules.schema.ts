import { z } from 'zod';

export const upsertCommunityRulesSchema = z.object({
  content: z.string().min(20, 'Content must be at least 20 characters').max(50000),
});

export type UpsertCommunityRulesInput = z.infer<typeof upsertCommunityRulesSchema>;
