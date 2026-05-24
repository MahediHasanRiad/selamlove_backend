import { z } from 'zod';

export const updateVisibilitySchema = z.object({
  visibilityMode: z.enum(['EVERYONE', 'MATCHES_ONLY', 'HIDDEN']),
});

export type UpdateVisibilityInput = z.infer<typeof updateVisibilitySchema>;
