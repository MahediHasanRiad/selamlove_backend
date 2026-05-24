import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import {
  googleSubscriptionService,
  GOOGLE_NOTIFICATION_TYPES,
  type GoogleRTDNPayload,
} from '@service/subscription/google.service';
import { subscriptionService } from '@service/db/subscription.service';
import { config } from '@config/config';
import type { Request, Response } from 'express';
import { googleWebhookSchema } from '../schemas/webhook.schema';

export class GoogleWebhookController {
  @catchAsync()
  @zodValidation(googleWebhookSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    // Google Pub/Sub wraps the message in a message.data field (base64)
    const message = req.body?.message;
    if (!message?.data) {
      throw new BadRequestError('Invalid Google Pub/Sub payload');
    }

    let rtdn: GoogleRTDNPayload;
    try {
      rtdn = googleSubscriptionService.decodePubSubMessage(message.data as string);
    } catch {
      throw new BadRequestError('Failed to decode Google Pub/Sub message');
    }

    config.logger.info(`Google RTDN received for package: ${rtdn.packageName}`);

    // Ignore test notifications
    if (rtdn.testNotification) {
      return ResponseHandler.success(res, { message: 'Acknowledged test notification' });
    }

    const notification = rtdn.subscriptionNotification;
    if (!notification) {
      return ResponseHandler.success(res, { message: 'Acknowledged' });
    }

    const { notificationType, purchaseToken, subscriptionId } = notification;

    config.logger.info(`Google RTDN: type=${notificationType} product=${subscriptionId}`);

    // Verify current state from Google's API
    const googleData = await googleSubscriptionService.verifyPurchase(
      purchaseToken,
      subscriptionId,
    );

    const orderId = googleData.orderId ?? purchaseToken;
    const sub = await subscriptionService.getByTransactionId(orderId);

    if (!sub) {
      config.logger.warn(`Google webhook: no subscription found for orderId ${orderId}`);
      // Return 200 to prevent Pub/Sub retries for unknown subscriptions
      return ResponseHandler.success(res, { message: 'Acknowledged' });
    }

    const endDate = new Date(Number(googleData.expiryTimeMillis ?? Date.now()));

    switch (notificationType) {
      case GOOGLE_NOTIFICATION_TYPES.PURCHASED:
      case GOOGLE_NOTIFICATION_TYPES.RENEWED:
      case GOOGLE_NOTIFICATION_TYPES.RECOVERED: 
      case GOOGLE_NOTIFICATION_TYPES.RESTARTED: {
        const plan =
          googleSubscriptionService.mapProductToPlan(subscriptionId) ?? (sub.plan as any);
        const startDate = new Date(Number(googleData.startTimeMillis ?? Date.now()));

        await subscriptionService.upsertSubscription({
          userId: sub.userId,
          plan,
          status: 'ACTIVE',
          provider: 'GOOGLE',
          transactionId: orderId,
          startDate,
          endDate,
          autoRenew: googleData.autoRenewing ?? false,
        });

        await subscriptionService.recordBillingEvent({
          subscriptionId: sub.id,
          type: notificationType === GOOGLE_NOTIFICATION_TYPES.PURCHASED ? 'PURCHASE' : 'RENEWAL',
          provider: 'GOOGLE',
          transactionId: orderId,
          amount: 0,
        });
        break;
      }

      case GOOGLE_NOTIFICATION_TYPES.CANCELED:
      case GOOGLE_NOTIFICATION_TYPES.REVOKED: {
        await subscriptionService.updateStatus(sub.userId, 'CANCELLED', false);
        await subscriptionService.recordBillingEvent({
          subscriptionId: sub.id,
          type: 'CANCELLATION',
          provider: 'GOOGLE',
          transactionId: orderId,
          amount: 0,
        });
        break;
      }

      case GOOGLE_NOTIFICATION_TYPES.EXPIRED: {
        await subscriptionService.updateStatus(sub.userId, 'EXPIRED');
        break;
      }

      default:
        config.logger.info(`Google RTDN: unhandled notification type ${notificationType}`);
    }

    return ResponseHandler.success(res, { message: 'Acknowledged' });
  }
}
