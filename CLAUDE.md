# SelamLove API Claude Code Instructions

## Project snapshot

SelamLove is a TypeScript Express API for a dating/social app. It uses:

- Express 5 with class-based controllers and route modules.
- Prisma 7 with PostgreSQL, generated client output at `src/generated/prisma`.
- Redis and BullMQ for cache/queues.
- Passport JWT auth with `req.user` populated through `requireAuth`.
- Zod schemas plus decorators for request validation.
- Vitest and Supertest for tests.
- pnpm as the package manager.

## Commands

Use pnpm for project commands:

- Install dependencies: `pnpm install`
- Start dev server: `pnpm dev`
- Build: `pnpm build`
- Lint: `pnpm lint`
- Fix lint: `pnpm lint:fix`
- Test: `pnpm test`
- Coverage: `pnpm test:coverage`
- Generate Prisma client: `pnpm prisma:generate`
- Create dev migration: `pnpm prisma:migrate`
- Deploy migrations: `pnpm prisma:deploy`
- Seed dev data: `pnpm seeds:dev`

Docker services are defined in `docker-compose.yml` for PostgreSQL and Redis. Use Docker only when a task needs a real database, Redis, queues, or migrations.

## Architecture

Important entry points:

- `src/bootstrap.ts` starts the application.
- `src/app.ts` builds and starts `Application`.
- `src/setupServer.ts` wires middleware, Swagger, monitoring, routes, 404, and global errors.
- `src/routes.ts` mounts feature routers under `/api/v1`.
- `src/config/*` owns environment validation, logger, Prisma, Passport, Swagger, and external services.
- `src/features/*` contains vertical feature modules.
- `src/shared/*` contains reusable decorators, helpers, queues, Redis, upload, email, OTP, push, and database services.
- `src/shared/services/*` owns reusable infrastructure and domain services. Follow its existing singleton service style before adding new service patterns.
- `src/shared/workers/*` owns BullMQ worker processors. Keep worker code there, separate from queue definitions.
- `prisma/schema.prisma` is the source of truth for database models and enums.

Follow the existing feature-module shape:

- `src/features/<feature>/<feature>.routes.ts`
- `src/features/<feature>/controllers/*.controller.ts`
- `src/features/<feature>/schemas/*.schema.ts`

## Coding conventions

- Keep TypeScript strict and avoid `any` unless the surrounding pattern already requires it.
- Prefer existing path aliases: `@config/*`, `@feature/*`, `@global/*`, `@service/*`, `@root/*`.
- Use class-based controllers with an `execute(req, res)` method.
- Wrap async controllers with `@catchAsync()`.
- Validate request bodies with `@zodValidation(schema)` when input is accepted.
- Return API responses through `ResponseHandler`.
- Throw typed errors from `@global/helpers/error-handler` instead of returning error JSON manually.
- Use `requireAuth` on routes that need the authenticated user.
- Check `req.user?.id` in controllers that require authentication and throw `NotAuthorizedError` if missing.
- Never return password hashes or secrets. Use Prisma `omit: { password: true }` or explicit `select`.
- Keep controller logic concise. Move repeated database or service behavior into `src/shared/services`.
- Preserve the existing CommonJS TypeScript setup.

## Database and Prisma

- Update `prisma/schema.prisma` first for model or enum changes.
- Add migrations with `pnpm prisma:migrate` in development.
- Run `pnpm prisma:generate` after schema changes.
- Import generated Prisma enums/types from `@root/generated/prisma`.
- Use `prisma.$transaction` for multi-write operations that must stay consistent.
- Use explicit `select`, `include`, or `omit` to avoid leaking sensitive fields.

## Shared services

Follow the service patterns under `src/shared/services/*`.

### Redis cache

- Cache classes live in `src/shared/services/redis`.
- New cache services should extend `BaseCache` from `redis/base.cache.ts`.
- `BaseCache` creates a Redis client from `config.REDIS_URL`, attaches an error listener, connects on construction, and provides `this.client` plus `this.log`.
- Export singleton instances, matching `tokenCache` and `userCache`.
- Use clear key namespaces such as `refresh:${userId}`.
- Set TTLs explicitly with Redis `EX` when data should expire.
- Serialize structured values with `JSON.stringify` and parse on read, matching `UserCache`.
- Catch and log non-critical cache errors when the API can safely fall back to the database.

### Queues and workers

- Queue classes live in `src/shared/services/queues`.
- Worker processors live in `src/shared/workers`.
- New queues should extend `BaseQueue` from `queues/base.queue.ts`.
- `BaseQueue` uses BullMQ with Redis connection from `config.REDIS_HOST`, `config.REDIS_PORT`, and `config.REDIS_PASSWORD`.
- Default jobs use 3 attempts, exponential backoff, immediate completed-job removal, and retention of the last 5 failed jobs.
- Queue events log completed, stalled, failed, and Redis/worker errors.
- Bull Board is registered through `serverAdapter` and mounted at `/queues`.
- Add jobs through protected queue methods such as `addJob`; expose domain-specific methods like `addEmailJob`.
- Keep job payloads plain JSON objects. Do not place secrets, large files, Express request/response objects, or database clients in jobs.
- Workers should update progress when useful, log success/failure, and rethrow failures so BullMQ retries correctly.
- Import queue singletons where needed so workers and Bull Board registration are initialized.

### Email flow

- Email jobs are queued through `emailQueue.addEmailJob(name, data)`.
- `EmailQueue` processes jobs on the `emails` queue with concurrency 10.
- `EmailWorker` calls `mailTransport.sendEmail(job.data)`.
- `mailTransport` uses Gmail OAuth2 configuration from `config`.
- `templateService` renders EJS templates from `src/shared/services/emails/templates/<templateName>/index.ejs`.
- When adding templates, keep partials under `templates/partials` and ensure `pnpm build` copies templates through `pnpm copy-templates`.

### OTP and 2FA

- Use `otpService` for sending and verifying OTPs and TOTP.
- OTPs are hashed before storage and older unused OTPs for the same purpose are marked used before creating a new one.
- Email OTP delivery goes through the email queue, not direct SMTP from controllers.
- TOTP backup codes are hashed and one-time use.
- Do not return OTP hashes, TOTP secrets, or backup code hashes from API responses.

### Push and upload

- Use `pushService` for Firebase Cloud Messaging.
- Firebase private keys are loaded from config and normalized with escaped newlines.
- Use `uploadService` for Cloudinary avatar and KYC uploads.
- Upload services delete temporary multer files in `finally` blocks.
- KYC document URLs and public IDs should be treated as sensitive.
- Multer upload middleware lives in `src/shared/globals/helpers/upload.ts`; reuse it instead of creating a second upload pipeline.

## API behavior

- Base API path is `/api/v1`.
- Health routes are mounted outside the base path.
- Swagger JSON is available at `/api-docs.json`; Swagger UI is mounted at `/api-docs`.
- Queue dashboard is mounted at `/queues`.
- Keep response messages user-facing and consistent with existing controllers.
- Prefer HTTP status helpers and custom errors over raw numeric status codes.

## Testing and verification

Before finishing code changes, run the narrowest useful checks:

- `pnpm lint` for style and static issues.
- `pnpm test` for behavior.
- `pnpm build` for type checking and emitted build validation.

If a check cannot run because environment variables, Docker services, database, Redis, or network access are missing, say exactly what blocked it and what was already verified.

## Safety rules

- Do not overwrite local uncommitted changes unless explicitly asked.
- Do not edit generated output in `src/generated/prisma`; change Prisma schema and regenerate instead.
- Do not commit secrets, `.env` files, private keys, service account JSON, or tokens.
- Do not invent external service credentials for SendGrid, Firebase, Google, Apple, Cloudinary, Twilio, Redis, or PostgreSQL.
- Be careful with destructive database actions. Ask before dropping data, resetting migrations, or deleting volumes.

## Claude skills for this repo

Use the project skills in `.claude/skills/` when relevant:

- `selamlove-feature-work`: adding or changing API features, controllers, routes, schemas, and services.
- `selamlove-prisma-data`: schema, migration, query, seed, and database changes.
- `selamlove-auth-security`: auth, JWT, 2FA, OTP, social login, KYC, reports, privacy, and security-sensitive flows.
- `selamlove-shared-services`: Redis cache, BullMQ queues/workers, email templates, OTP, push, upload, and shared DB services.
- `selamlove-testing-review`: tests, regression checks, code review, and verification.
