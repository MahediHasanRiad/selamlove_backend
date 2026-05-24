import dotenv from 'dotenv';
import { z } from 'zod';
import { Logger } from '@config/logger';

dotenv.config();

const logger = new Logger('env-validation');

const schema = z.object({
  APP_NAME: z.string().optional(),

  NODE_ENV: z.enum(['development', 'test', 'production']),

  PORT: z
    .string()
    .transform((val) => parseInt(val, 10))
    .refine((num) => !isNaN(num) && num > 0, {
      message: 'PORT must be a positive integer',
    }),

  API_URL: z.url('API_URL must be a valid URL'),

  DATABASE_URL: z.url('DATABASE_URL must be a valid URL'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT access secret must be at least 32 chars'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT refresh secret must be at least 32 chars'),

  REDIS_URL: z.url('REDIS_URL must be a valid URL'),
  REDIS_PASSWORD: z.string(),
  REDIS_HOST: z.string(),
  REDIS_PORT: z
    .string()
    .transform((val) => parseInt(val, 10))
    .refine((num) => !isNaN(num) && num > 0, {
      message: 'REDIS_PORT must be a positive integer',
    }),

  CLOUD_NAME: z.string().min(1, 'CLOUD_NAME is required'),
  CLOUD_API_KEY: z.string().min(1, 'CLOUD_API_KEY is required'),
  CLOUD_API_SECRET: z.string().min(1, 'CLOUD_API_SECRET is required'),

  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
  GOOGLE_CLIENT_SECRET: z.string().min(1, 'GOOGLE_CLIENT_SECRET is required'),
  GOOGLE_REFRESH_TOKEN: z.string().min(1, 'GOOGLE_REFRESH_TOKEN is required'),
  GOOGLE_EMAIL_USER: z.email('GOOGLE_EMAIL_USER must be a valid email address'),

  APPLE_CLIENT_ID: z.string().min(1, 'APPLE_CLIENT_ID is required'),
  APPLE_TEAM_ID: z.string().min(1, 'APPLE_TEAM_ID is required'),
  APPLE_KEY_ID: z.string().min(1, 'APPLE_KEY_ID is required'),
  APPLE_PRIVATE_KEY_PATH: z.string().min(1, 'APPLE_PRIVATE_KEY_PATH is required'),

  FIREBASE_PROJECT_ID: z.string().min(1, 'FIREBASE_PROJECT_ID is required'),
  FIREBASE_PRIVATE_KEY: z.string().min(1, 'FIREBASE_PRIVATE_KEY is required'),
  FIREBASE_CLIENT_EMAIL: z.string().min(1, 'FIREBASE_CLIENT_EMAIL is required'),

  // Apple IAP
  APPLE_SHARED_SECRET: z.string().optional(),

  // Google Play
  GOOGLE_PLAY_PACKAGE_NAME: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_KEY: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  logger.error('Invalid environment variables', z.treeifyError(parsed.error), 'EnvValidation');

  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof schema>;
