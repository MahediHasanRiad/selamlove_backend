import { z } from 'zod';

export const resetPasswordSchema = z
  .object({
    email: z.string().email().toLowerCase(),
    code: z.string().length(6),
    password: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
