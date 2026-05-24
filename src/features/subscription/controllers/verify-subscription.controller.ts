import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { appleSubscriptionService } from '@service/subscription/apple.service';
import { googleSubscriptionService } from '@service/subscription/google.service';
import { subscriptionService } from '@service/db/subscription.service';
import type { Request, Response } from 'express';
import { verifySubscriptionSchema } from '../schemas/verify-subscription.schema';

export class VerifySubscriptionController {
  @catchAsync()
  @zodValidation(verifySubscriptionSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;
    const body = req.body as {
      provider: 'APPLE' | 'GOOGLE';
      receipt?: string;
      purchaseToken?: string;
      productId?: string;
    };

    if (body.provider === 'APPLE') {
      const receipt = body.receipt!;
      const result = await appleSubscriptionService.verifyReceipt(receipt);
      const transaction = appleSubscriptionService.getActiveTransaction(result.latestReceiptInfo);

      if (!transaction) {
        throw new BadRequestError('No active Apple subscription found for this receipt');
      }

      const plan = appleSubscriptionService.mapProductToPlan(transaction.product_id);
      if (!plan) {
        throw new BadRequestError(`Unknown Apple product: ${transaction.product_id}`);
      }

      const startDate = new Date(Number(transaction.purchase_date_ms));
      const endDate = new Date(Number(transaction.expires_date_ms));
      const autoRenew = result.pendingRenewalInfo[0]?.auto_renew_status === '1';

      const subscription = await subscriptionService.upsertSubscription({
        userId,
        plan,
        status: 'ACTIVE',
        provider: 'APPLE',
        transactionId: transaction.transaction_id,
        receiptData: receipt,
        startDate,
        endDate,
        autoRenew,
      });

      await subscriptionService.recordBillingEvent({
        subscriptionId: subscription.id,
        type: 'PURCHASE',
        provider: 'APPLE',
        transactionId: transaction.transaction_id,
        amount: 0,
        receiptData: receipt,
      });

      return ResponseHandler.success(res, {
        message: 'Apple subscription verified and activated',
        data: {
          plan: subscription.plan,
          status: subscription.status,
          endDate: subscription.endDate,
        },
      });
    }

    // Google
    const { purchaseToken, productId } = body as { purchaseToken: string; productId: string };
    const googleData = await googleSubscriptionService.verifyPurchase(purchaseToken, productId);

    const plan = googleSubscriptionService.mapProductToPlan(productId);
    if (!plan) {
      throw new BadRequestError(`Unknown Google product: ${productId}`);
    }

    const status = googleSubscriptionService.mapGoogleStatus(googleData);
    const startDate = new Date(Number(googleData.startTimeMillis ?? Date.now()));
    const endDate = new Date(Number(googleData.expiryTimeMillis ?? Date.now()));
    const autoRenew = googleData.autoRenewing ?? false;

    const subscription = await subscriptionService.upsertSubscription({
      userId,
      plan,
      status,
      provider: 'GOOGLE',
      transactionId: googleData.orderId ?? purchaseToken,
      startDate,
      endDate,
      autoRenew,
    });

    // Acknowledge the purchase to prevent auto-refund
    await googleSubscriptionService.acknowledgePurchase(purchaseToken, productId);

    await subscriptionService.recordBillingEvent({
      subscriptionId: subscription.id,
      type: 'PURCHASE',
      provider: 'GOOGLE',
      transactionId: googleData.orderId ?? purchaseToken,
      amount: 0,
    });

    return ResponseHandler.success(res, {
      message: 'Google subscription verified and activated',
      data: {
        plan: subscription.plan,
        status: subscription.status,
        endDate: subscription.endDate,
      },
    });
  }
}
