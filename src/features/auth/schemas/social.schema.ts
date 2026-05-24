import { z } from 'zod';

export const googleTokenSchema = z.object({
  idToken: z.string().min(1),
});

export const appleTokenSchema = z.object({
  identityToken: z.string().min(1),
  fullName: z.string().min(1).optional(),
});

export const facebookTokenSchema = z.object({
  accessToken: z.string().min(1),
});

export const fcmTokenSchema = z.object({
  fcmToken: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1).optional(),
  logoutAll: z.boolean().optional(),
});
