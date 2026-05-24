import { env } from './env.validation';
import { Logger } from './logger';
import { CloudinaryService } from './cloudinary';

class Config {
  // Core
  public readonly APP_NAME: string = env.APP_NAME || 'selamlove-api';
  public readonly NODE_ENV: string = env.NODE_ENV || 'development';
  public readonly PORT: number = env.PORT;
  public readonly API_URL: string = env.API_URL;

  // Database
  public readonly DATABASE_URL: string = env.DATABASE_URL;

  // Auth
  public readonly JWT_ACCESS_SECRET: string = env.JWT_ACCESS_SECRET;
  public readonly JWT_REFRESH_SECRET: string = env.JWT_REFRESH_SECRET;

  // Client

  // Infra
  public readonly REDIS_URL: string = env.REDIS_URL;
  public readonly REDIS_PASSWORD: string = env.REDIS_PASSWORD;
  public readonly REDIS_HOST: string = env.REDIS_HOST;
  public readonly REDIS_PORT: number = env.REDIS_PORT;

  // Auth providers
  public readonly GOOGLE_CLIENT_ID: string = env.GOOGLE_CLIENT_ID;
  public readonly GOOGLE_CLIENT_SECRET: string = env.GOOGLE_CLIENT_SECRET;
  public readonly GOOGLE_REFRESH_TOKEN: string = env.GOOGLE_REFRESH_TOKEN;
  public readonly GOOGLE_EMAIL_USER: string = env.GOOGLE_EMAIL_USER;

  public readonly APPLE_CLIENT_ID: string = env.APPLE_CLIENT_ID;
  public readonly APPLE_TEAM_ID: string = env.APPLE_TEAM_ID;
  public readonly APPLE_KEY_ID: string = env.APPLE_KEY_ID;
  public readonly APPLE_PRIVATE_KEY_PATH: string = env.APPLE_PRIVATE_KEY_PATH;

  public readonly FIREBASE_PROJECT_ID: string = env.FIREBASE_PROJECT_ID;
  public readonly FIREBASE_PRIVATE_KEY: string = env.FIREBASE_PRIVATE_KEY;
  public readonly FIREBASE_CLIENT_EMAIL: string = env.FIREBASE_CLIENT_EMAIL;

  // Apple IAP
  public readonly APPLE_SHARED_SECRET: string | undefined = env.APPLE_SHARED_SECRET;

  // Google Play
  public readonly GOOGLE_PLAY_PACKAGE_NAME: string | undefined = env.GOOGLE_PLAY_PACKAGE_NAME;
  public readonly GOOGLE_SERVICE_ACCOUNT_EMAIL: string | undefined =
    env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  public readonly GOOGLE_SERVICE_ACCOUNT_KEY: string | undefined = env.GOOGLE_SERVICE_ACCOUNT_KEY;

  // Services
  public readonly logger: Logger;
  public readonly cloudinary: CloudinaryService;

  constructor() {
    this.logger = new Logger('selamlove-api');

    // Initialize external services
    this.cloudinary = new CloudinaryService(
      env.CLOUD_NAME,
      env.CLOUD_API_KEY,
      env.CLOUD_API_SECRET,
    );
  }

  public initialize(): void {
    this.cloudinary.init();

    this.logger.info('Configuration initialized', {
      env: this.NODE_ENV,
      port: this.PORT,
    });
  }
}

export const config: Config = new Config();
