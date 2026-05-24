import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string({ error: 'Name is required' }).min(2).max(50),

    email: z
      .string({ error: 'Email is required' })
      .email({ message: 'Invalid email address' })
      .toLowerCase(),

    password: z.string().min(8, { message: 'Password must be at least 8 characters long' }),

    confirmPassword: z
      .string()
      .min(8, { message: 'Confirm password must be at least 8 characters long' }),

    country: z.string().min(2).max(50),

    // Optional (recommended)
    locationLng: z.number().optional(),
    locationLat: z.number().optional(),
    city: z.string().min(2).max(50).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
