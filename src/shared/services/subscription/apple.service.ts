import { config } from '@config/config';
import type { Logger } from '@config/logger';
import axios from 'axios';

export interface AppleReceiptVerifyResult {
  status: number;
  environment: string;
  latestReceiptInfo: AppleLatestReceiptInfo[];
  pendingRenewalInfo: ApplePendingRenewalInfo[];
}

export interface AppleLatestReceiptInfo {
  transaction_id: string;
  product_id: string;
  purchase_date_ms: string;
  expires_date_ms: string;
  quantity: string;
  is_trial_period: string;
  cancellation_date_ms?: string;
}

export interface ApplePendingRenewalInfo {
  product_id: string;
  auto_renew_status: string;
  expiration_intent?: string;
}

export interface AppleServerNotificationPayload {
  notification_type: string;
  environment: string;
  unified_receipt?: {
    latest_receipt: string;
    latest_receipt_info: AppleLatestReceiptInfo[];
    pending_renewal_info: ApplePendingRenewalInfo[];
    status: number;
  };
  auto_renew_status?: string;
  auto_renew_product_id?: string;
}

const APPLE_VERIFY_URL_PROD = 'https://buy.itunes.apple.com/verifyReceipt';
const APPLE_VERIFY_URL_SANDBOX = 'https://sandbox.itunes.apple.com/verifyReceipt';

// Apple status 21007 means the receipt is from sandbox but sent to production
const APPLE_SANDBOX_STATUS = 21007;

class AppleSubscriptionService {
  private readonly log: Logger;
  private readonly sharedSecret: string;

  constructor() {
    this.log = config.logger;
    this.sharedSecret = config.APPLE_SHARED_SECRET ?? '';
  }

  /**
   * Verifies an Apple receipt with Apple's servers.
   * Automatically retries with the sandbox URL if the environment is sandbox.
   */
  async verifyReceipt(receipt: string): Promise<AppleReceiptVerifyResult> {
    const result = await this.callAppleVerifyAPI(APPLE_VERIFY_URL_PROD, receipt);

    if (result.status === APPLE_SANDBOX_STATUS) {
      this.log.info('Apple receipt is from sandbox — retrying with sandbox URL');
      return this.callAppleVerifyAPI(APPLE_VERIFY_URL_SANDBOX, receipt);
    }

    if (result.status !== 0) {
      throw new Error(`Apple receipt verification failed: status ${result.status}`);
    }

    return result;
  }

  private async callAppleVerifyAPI(
    url: string,
    receipt: string,
  ): Promise<AppleReceiptVerifyResult> {
    const response = await axios.post<{
      status: number;
      environment: string;
      latest_receipt_info?: AppleLatestReceiptInfo[];
      pending_renewal_info?: ApplePendingRenewalInfo[];
    }>(
      url,
      {
        'receipt-data': receipt,
        password: this.sharedSecret,
        'exclude-old-transactions': true,
      },
      { timeout: 10_000 },
    );

    return {
      status: response.data.status,
      environment: response.data.environment,
      latestReceiptInfo: response.data.latest_receipt_info ?? [],
      pendingRenewalInfo: response.data.pending_renewal_info ?? [],
    };
  }

  /**
   * Extracts the most recent active transaction from verified receipt data.
   */
  getActiveTransaction(info: AppleLatestReceiptInfo[]): AppleLatestReceiptInfo | null {
    const now = Date.now();

    const active = info
      .filter((t) => {
        const expiresMs = Number(t.expires_date_ms);
        const cancelledMs = t.cancellation_date_ms ? Number(t.cancellation_date_ms) : null;
        return expiresMs > now && (cancelledMs === null || cancelledMs > now);
      })
      .sort((a, b) => Number(b.expires_date_ms) - Number(a.expires_date_ms));

    return active[0] ?? null;
  }

  /**
   * Maps Apple product ID to subscription plan.
   */
  mapProductToPlan(productId: string): 'MONTHLY' | 'YEARLY' | null {
    if (productId.includes('monthly')) return 'MONTHLY';
    if (productId.includes('yearly') || productId.includes('annual')) return 'YEARLY';
    return null;
  }

  /**
   * Parses an Apple Server Notification and returns the latest receipt info array.
   */
  parseServerNotification(payload: AppleServerNotificationPayload): {
    type: string;
    latestReceiptInfo: AppleLatestReceiptInfo[];
    pendingRenewalInfo: ApplePendingRenewalInfo[];
  } {
    return {
      type: payload.notification_type,
      latestReceiptInfo: payload.unified_receipt?.latest_receipt_info ?? [],
      pendingRenewalInfo: payload.unified_receipt?.pending_renewal_info ?? [],
    };
  }
}

export const appleSubscriptionService = new AppleSubscriptionService();
