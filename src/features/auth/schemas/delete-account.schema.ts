import { z } from 'zod';

export const deleteAccountSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});
