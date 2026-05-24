import { TwoFactorMethod } from '@root/generated/prisma';
import { z } from 'zod';

export const twoFactorVerifySchema = z.object({
  preToken: z.string().min(1),
  code: z.string().min(6),
  isBackupCode: z.boolean().optional(),
});

export const twoFactorSetupSchema = z.object({
  method: z.nativeEnum(TwoFactorMethod),
});

export const twoFactorConfirmSchema = z.object({
  method: z.nativeEnum(TwoFactorMethod),
  code: z.string().min(6),
});
