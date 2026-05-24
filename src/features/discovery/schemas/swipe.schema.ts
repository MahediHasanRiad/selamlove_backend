import { z } from 'zod';

export const swipeSchema = z.object({
  toUserId: z.string().uuid('toUserId must be a valid UUID'),
  action: z.enum(['LIKE', 'PASS', 'SUPERLIKE']),
});

export type SwipeInput = z.infer<typeof swipeSchema>;
