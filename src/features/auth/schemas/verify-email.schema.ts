import { z } from 'zod';

export const verifyEmailSchema = z.object({
  email: z.string().min(1),
  code: z.string().length(6),
});

export const resendVerificationSchema = z.object({
  email: z.string().min(1),
});
