import { z } from 'zod';

export const createFaqSchema = z.object({
  question: z.string().min(5, 'Question must be at least 5 characters').max(500),
  answer: z.string().min(10, 'Answer must be at least 10 characters').max(5000),
  order: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export type CreateFaqInput = z.infer<typeof createFaqSchema>;
