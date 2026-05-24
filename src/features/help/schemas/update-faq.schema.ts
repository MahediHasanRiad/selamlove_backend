import { z } from 'zod';

export const updateFaqSchema = z
  .object({
    question: z.string().min(5).max(500).optional(),
    answer: z.string().min(10).max(5000).optional(),
    order: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided: question, answer, order, isActive',
  });

export type UpdateFaqInput = z.infer<typeof updateFaqSchema>;
