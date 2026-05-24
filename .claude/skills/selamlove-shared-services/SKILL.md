---
name: selamlove-shared-services
description: Work with SelamLove shared services and workers, including Redis cache, BullMQ queues/workers, email templates, OTP, push notifications, Cloudinary upload, and shared database services.
---

# SelamLove Shared Services

Use this skill when touching anything under `src/shared/services/*` or `src/shared/workers/*`, or when a feature needs caching, queues, workers, email, OTP, push notifications, uploads, or reusable database service logic.

## Service layout

- `db/`: reusable Prisma service methods.
- `redis/`: Redis cache wrappers.
- `queues/`: BullMQ queue classes and Bull Board registration.
- `src/shared/workers/`: BullMQ job processors.
- `emails/`: Nodemailer transport, EJS template renderer, and templates.
- `otp/`: OTP, email verification, password reset OTP, TOTP, and backup-code logic.
- `push/`: Firebase Cloud Messaging.
- `upload/`: Cloudinary uploads and deletes.

## Redis cache pattern

1. Extend `BaseCache` from `src/shared/services/redis/base.cache.ts`.
2. Let `BaseCache` own Redis client creation, connection, and error logging.
3. Export a singleton instance at the bottom of the file.
4. Use namespaced keys like `refresh:${userId}`.
5. Set TTLs with `EX` for expiring values.
6. JSON encode/decode structured values.
7. Log cache errors and return a safe fallback when cache misses or failures should not break the request.

Existing examples:

- `tokenCache.saveRefreshToken(userId, token)` stores `refresh:${userId}` for 7 days.
- `userCache.saveUserToCache(key, value, ttl)` stores JSON for 1 hour by default.

## Queue and worker pattern

1. Extend `BaseQueue` from `src/shared/services/queues/base.queue.ts`.
2. Keep queue-specific public methods small, such as `addEmailJob(name, data)`.
3. Use BullMQ jobs with plain JSON payloads.
4. Keep secrets, request/response objects, uploaded file buffers, Prisma clients, and class instances out of job payloads.
5. Put job processing code in `src/shared/workers`.
6. Log completed, failed, and worker error events.
7. Rethrow worker errors so BullMQ attempts and backoff work.

`BaseQueue` already configures:

- Redis connection from `config.REDIS_HOST`, `config.REDIS_PORT`, and `config.REDIS_PASSWORD`.
- Default attempts: 3.
- Exponential backoff with 2000ms delay.
- `removeOnComplete: { count: 0 }`.
- `removeOnFail: { count: 5 }`.
- QueueEvents logging for completed, stalled, failed, and errors.
- Bull Board via `serverAdapter`, mounted by routes at `/queues`.
- Periodic cleanup of old completed, failed, waiting, and active jobs.

## Email job flow

The current email path is:

`controller/service -> otpService or direct service -> emailQueue.addEmailJob(...) -> EmailQueue -> EmailWorker -> mailTransport.sendEmail(...) -> templateService.render(...) -> Gmail OAuth2`

Rules:

- Prefer queued email delivery over direct SMTP in controllers.
- Use `receiverEmail`, `subject`, `templateName`, and `templateData` payload fields for templated email jobs.
- Add EJS templates at `src/shared/services/emails/templates/<templateName>/index.ejs`.
- Shared EJS partials live in `templates/partials`.
- Remember the build copies templates with `pnpm copy-templates`.
- Do not log OTP codes or sensitive tokens in new code.

## OTP and 2FA pattern

- Use `otpService.sendOtp(email, purpose, method)` to create and deliver OTPs.
- `sendOtp` marks older unused OTPs for the same purpose as used before creating the new one.
- OTP codes are hashed with `otpHelper.hash` before storage.
- Email OTPs enqueue `verificationEmail`; SMS is currently a placeholder.
- Verification enforces expiry and max attempts.
- Use `setupTotp`, `verifyTotp`, and `verifyTotpBackupCode` for authenticator-app flows.
- Backup codes are hashed and removed after use.
- Never return stored OTP hashes, TOTP secret records, or backup code hashes.

## Push notification pattern

- Use `pushService.send(token, title, body, data)`.
- Firebase Admin is initialized once if no app exists.
- FCM `data` values must be strings.
- Treat FCM tokens as sensitive user data.
- Let push errors bubble when the caller needs to know delivery failed; otherwise catch and log at the caller.

## Upload pattern

- Use `Upload` middleware from `src/shared/globals/helpers/upload.ts` for multipart parsing.
- Use `uploadService` for Cloudinary persistence.
- Avatar uploads use folder `selamlove/avatars`, public id `avatar_${userId}`, face crop, and overwrite.
- KYC uploads use folder `selamlove/kyc`, public id `kyc_${userId}_${side}`, and overwrite.
- Temp files are deleted in `finally`; preserve this behavior for every upload method.
- Delete replaced avatars/documents by public id when appropriate.
- Treat KYC images, document URLs, and public IDs as sensitive.

## Shared DB service pattern

- Keep reusable Prisma reads/writes in `src/shared/services/db`.
- Use explicit `omit`, `select`, or `include` to control returned data.
- `profileService.getFullProfile` is the reference for excluding account secrets from profile responses.
- Avoid adding broad generic methods that make it easy to leak sensitive fields.

## Verification

For service changes, run the narrowest useful checks:

- `pnpm build` for TypeScript and template-copy behavior.
- `pnpm test` for behavior.
- `pnpm lint` for static issues.

If Redis, PostgreSQL, Firebase, Cloudinary, Gmail OAuth2, or other credentials are unavailable, state which integration could not be exercised.
