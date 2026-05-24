import { z } from 'zod';

export const appleWebhookSchema = z
  .object({
    notification_type: z.string().min(1, 'notification_type is required'),
    environment: z.string().optional(),
    unified_receipt: z
      .object({
        latest_receipt: z.string().optional(),
        latest_receipt_info: z
          .array(
            z.object({
              transaction_id: z.string().min(1),
              product_id: z.string().min(1),
              purchase_date_ms: z.string().min(1),
              expires_date_ms: z.string().min(1),
              quantity: z.string().optional(),
              is_trial_period: z.string().optional(),
              cancellation_date_ms: z.string().optional(),
            }),
          )
          .optional(),
        pending_renewal_info: z
          .array(
            z.object({
              product_id: z.string().optional(),
              auto_renew_status: z.string().optional(),
              expiration_intent: z.string().optional(),
            }),
          )
          .optional(),
        status: z.number().optional(),
      })
      .optional(),
    auto_renew_status: z.string().optional(),
    auto_renew_product_id: z.string().optional(),
  })
  .passthrough();

export const googleWebhookSchema = z
  .object({
    message: z.object({
      data: z.string().min(1, 'message.data is required'),
      messageId: z.string().optional(),
      message_id: z.string().optional(),
      publishTime: z.string().optional(),
      publish_time: z.string().optional(),
      attributes: z.record(z.string(), z.string()).optional(),
    }),
    subscription: z.string().optional(),
  })
  .passthrough();

export type AppleWebhookInput = z.infer<typeof appleWebhookSchema>;
export type GoogleWebhookInput = z.infer<typeof googleWebhookSchema>;
