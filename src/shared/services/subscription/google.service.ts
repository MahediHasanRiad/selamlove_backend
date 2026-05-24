import { config } from '@config/config';
import type { Logger } from '@config/logger';
import { GoogleAuth } from 'google-auth-library';
import axios from 'axios';

export interface GoogleSubscriptionData {
  kind: string;
  startTimeMillis?: string;
  expiryTimeMillis?: string;
  autoRenewing?: boolean;
  cancelReason?: number;
  paymentState?: number;
  orderId?: string;
  purchaseType?: number;
  acknowledgementState?: number;
}

export interface GoogleRTDNPayload {
  version: string;
  packageName: string;
  eventTimeMillis: string;
  subscriptionNotification?: {
    version: string;
    notificationType: number;
    purchaseToken: string;
    subscriptionId: string;
  };
  testNotification?: { version: string };
}

export const GOOGLE_NOTIFICATION_TYPES = {
  RECOVERED: 1,
  RENEWED: 2,
  CANCELED: 3,
  PURCHASED: 4,
  ON_HOLD: 5,
  IN_GRACE_PERIOD: 6,
  RESTARTED: 7,
  PRICE_CHANGE_CONFIRMED: 8,
  DEFERRED: 9,
  PAUSED: 10,
  PAUSE_SCHEDULE_CHANGED: 11,
  REVOKED: 12,
  EXPIRED: 13,
} as const;

const ANDROID_PUBLISHER_BASE =
  'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';

class GoogleSubscriptionService {
  private readonly log: Logger;
  private readonly packageName: string;

  constructor() {
    this.log = config.logger;
    this.packageName = config.GOOGLE_PLAY_PACKAGE_NAME ?? '';
  }

  private async getAccessToken(): Promise<string> {
    const auth = new GoogleAuth({
      credentials: {
        client_email: config.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? '',
        private_key: (config.GOOGLE_SERVICE_ACCOUNT_KEY ?? '').replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    const client = await auth.getClient();
    const tokenResponse = await client.getAccessToken();
    if (!tokenResponse.token) {
      throw new Error('Failed to obtain Google access token');
    }
    return tokenResponse.token;
  }

  /**
   * Verifies a Google Play subscription purchase with Google's REST API.
   */
  async verifyPurchase(
    purchaseToken: string,
    subscriptionId: string,
  ): Promise<GoogleSubscriptionData> {
    const token = await this.getAccessToken();

    const url = `${ANDROID_PUBLISHER_BASE}/${this.packageName}/purchases/subscriptions/${subscriptionId}/tokens/${purchaseToken}`;

    const response = await axios.get<GoogleSubscriptionData>(url, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10_000,
    });

    return response.data;
  }

  async acknowledgePurchase(purchaseToken: string, subscriptionId: string): Promise<void> {
    const token = await this.getAccessToken();

    const url = `${ANDROID_PUBLISHER_BASE}/${this.packageName}/purchases/subscriptions/${subscriptionId}/tokens/${purchaseToken}:acknowledge`;

    await axios.post(url, {}, { headers: { Authorization: `Bearer ${token}` }, timeout: 10_000 });
    this.log.info(`Google subscription acknowledged: ${subscriptionId}`);
  }

  mapProductToPlan(subscriptionId: string): 'MONTHLY' | 'YEARLY' | null {
    if (subscriptionId.includes('monthly')) return 'MONTHLY';
    if (subscriptionId.includes('yearly') || subscriptionId.includes('annual')) return 'YEARLY';
    return null;
  }

  mapGoogleStatus(
    data: GoogleSubscriptionData,
    notificationType?: number,
  ): 'ACTIVE' | 'CANCELLED' | 'EXPIRED' {
    if (notificationType === GOOGLE_NOTIFICATION_TYPES.CANCELED) return 'CANCELLED';
    if (notificationType === GOOGLE_NOTIFICATION_TYPES.EXPIRED) return 'EXPIRED';
    if (notificationType === GOOGLE_NOTIFICATION_TYPES.REVOKED) return 'CANCELLED';

    const now = Date.now();
    const expiryMs = data.expiryTimeMillis ? Number(data.expiryTimeMillis) : 0;
    if (expiryMs < now) return 'EXPIRED';
    if (data.cancelReason !== undefined) return 'CANCELLED';
    return 'ACTIVE';
  }

  decodePubSubMessage(base64Data: string): GoogleRTDNPayload {
    const json = Buffer.from(base64Data, 'base64').toString('utf-8');
    return JSON.parse(json) as GoogleRTDNPayload;
  }
}

export const googleSubscriptionService = new GoogleSubscriptionService();
