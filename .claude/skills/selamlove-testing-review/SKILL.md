---
name: selamlove-testing-review
description: Test, review, and verify SelamLove API changes with focused checks and code-review discipline.
---

# SelamLove Testing And Review

Use this skill when adding tests, fixing regressions, reviewing code, or deciding what verification is enough for a change.

## Test commands

- All tests: `pnpm test`
- Watch tests: `pnpm test:watch`
- Coverage: `pnpm test:coverage`
- Lint: `pnpm lint`
- Build/type check: `pnpm build`

Vitest is configured for Node and includes `src/**/*.test.ts`.

## Testing guidance

- Add targeted tests for new endpoint behavior, validation, auth failures, and error cases.
- Use Supertest for Express API tests.
- Build the app through existing application/server setup so middleware and routes behave like production.
- Set `NODE_ENV=test` in test setup when needed to avoid monitoring and process-exit handlers.
- Mock external providers such as SendGrid, Firebase, Twilio, Cloudinary, Google, Apple, and Redis unless the task explicitly needs integration coverage.
- For Prisma-heavy behavior, prefer a real test database only if the project already has one configured. Otherwise, use focused unit tests/mocks and report the limitation.

## Review checklist

- Are routes protected with `requireAuth` where needed?
- Does the controller check `req.user?.id` before using it?
- Are request bodies validated with Zod?
- Are responses sent through `ResponseHandler`?
- Are errors represented with custom error classes?
- Are password/token/OTP/TOTP/KYC secrets excluded from responses?
- Are multi-write operations transactional?
- Did Prisma schema changes include generated client and migration steps when possible?
- Did the change preserve base paths under `/api/v1`?

## Reporting

When verification is blocked, state the exact blocker, such as missing environment variables, unavailable PostgreSQL/Redis, absent dependencies, or external network access.
