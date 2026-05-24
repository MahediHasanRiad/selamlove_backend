import { z } from 'zod';

export const reorderFaqsSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid('Each item id must be a valid UUID'),
        order: z.number().int().min(0),
      }),
    )
    .min(1, 'At least one item is required'),
});

export type ReorderFaqsInput = z.infer<typeof reorderFaqsSchema>;
