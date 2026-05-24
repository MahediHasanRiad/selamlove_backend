import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { appleSubscriptionService } from '@service/subscription/apple.service';
import { subscriptionService } from '@service/db/subscription.service';
import { config } from '@config/config';
import type { Request, Response } from 'express';
import type { AppleServerNotificationPayload } from '@service/subscription/apple.service';
import { appleWebhookSchema } from '../schemas/webhook.schema';

// Apple notification types that indicate cancellation
const CANCELLATION_TYPES = new Set(['CANCEL', 'REFUND', 'REVOKE']);

// Apple notification types that indicate expiry
const EXPIRY_TYPES = new Set(['DID_FAIL_TO_RENEW', 'EXPIRED']);

// Apple notification types that indicate renewal / purchase
const RENEWAL_TYPES = new Set(['DID_RENEW', 'INITIAL_BUY', 'DID_RECOVER', 'INTERACTIVE_RENEWAL']);

export class AppleWebhookController {
  @catchAsync()
  @zodValidation(appleWebhookSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const payload = req.body as AppleServerNotificationPayload;

    if (!payload?.notification_type) {
      throw new BadRequestError(`Invalid Apple webhook payload`);
    }

    config.logger.info(`Apple webhook received: ${payload.notification_type}`);

    const { type, latestReceiptInfo, pendingRenewalInfo } =
      appleSubscriptionService.parseServerNotification(payload);

    // Find which user this subscription belongs to via transactionId
    const transaction = appleSubscriptionService.getActiveTransaction(latestReceiptInfo);
    if (!transaction) {
      // Expired receipt — find by any transaction in the list
      const anyTx = latestReceiptInfo[0];
      if (!anyTx) {
        // Nothing to process
        return ResponseHandler.success(res, { message: 'Acknowledged' });
      }

      const sub = await subscriptionService.getByTransactionId(anyTx.transaction_id);
      if (!sub) {
        config.logger.warn(`Apple webhook: subscription not found for txn ${anyTx.transaction_id}`);
        return ResponseHandler.success(res, { message: 'Acknowledged' });
      }

      if (CANCELLATION_TYPES.has(type)) {
        await subscriptionService.updateStatus(sub.userId, 'CANCELLED', false);
      } else if (EXPIRY_TYPES.has(type)) {
        await subscriptionService.updateStatus(sub.userId, 'EXPIRED');
      }

      return ResponseHandler.success(res, { message: 'Acknowledged' });
    }

    const sub = await subscriptionService.getByTransactionId(transaction.transaction_id);
    if (!sub) {
      config.logger.warn(
        `Apple webhook: no subscription found for txn ${transaction.transaction_id}`,
      );
      return ResponseHandler.success(res, { message: 'Acknowledged' });
    }

    const plan = appleSubscriptionService.mapProductToPlan(transaction.product_id) ?? sub.plan;
    const startDate = new Date(Number(transaction.purchase_date_ms));
    const endDate = new Date(Number(transaction.expires_date_ms));
    const autoRenew = pendingRenewalInfo[0]?.auto_renew_status === '1';

    if (RENEWAL_TYPES.has(type)) {
      await subscriptionService.upsertSubscription({
        userId: sub.userId,
        plan: plan as any,
        status: 'ACTIVE',
        provider: 'APPLE',
        transactionId: transaction.transaction_id,
        startDate,
        endDate,
        autoRenew,
      });

      await subscriptionService.recordBillingEvent({
        subscriptionId: sub.id,
        type: type === 'INITIAL_BUY' ? 'PURCHASE' : 'RENEWAL',
        provider: 'APPLE',
        transactionId: transaction.transaction_id,
        amount: 0,
      });
    } else if (CANCELLATION_TYPES.has(type)) {
      await subscriptionService.updateStatus(sub.userId, 'CANCELLED', false);
      await subscriptionService.recordBillingEvent({
        subscriptionId: sub.id,
        type: 'CANCELLATION',
        provider: 'APPLE',
        transactionId: transaction.transaction_id,
        amount: 0,
      });
    } else if (EXPIRY_TYPES.has(type)) {
      await subscriptionService.updateStatus(sub.userId, 'EXPIRED');
    }

    return ResponseHandler.success(res, { message: 'Acknowledged' });
  }
}
