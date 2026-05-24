---
name: selamlove-auth-security
description: Work on SelamLove authentication, authorization, privacy, 2FA, OTP, KYC, reports, blocking, and other security-sensitive API flows.
---

# SelamLove Auth And Security

Use this skill for login, registration, JWT refresh/logout, social auth, 2FA, OTP, password reset, FCM token updates, KYC, reports, blocks, admin-only flows, visibility, and notification privacy.

## Security checklist

- Require `requireAuth` for private endpoints.
- Check `req.user?.id` inside protected controllers and throw `NotAuthorizedError` if it is missing.
- Verify admin-only actions against authenticated user role before performing privileged reads or writes.
- Never return password hashes, refresh token hashes, reset tokens, email verification tokens, OTP codes, TOTP secrets, private keys, or raw service credentials.
- Hash passwords with the project's existing bcrypt pattern.
- Reuse OTP and token helpers/services instead of introducing a second implementation.
- Keep user-facing errors helpful but avoid disclosing whether sensitive tokens or accounts exist when that would weaken security.
- Use rate limiters on auth, OTP, password reset, and resend flows.
- Use transactions for account creation, token rotation, report/block side effects, or KYC review changes that update multiple records.

## Existing modules to inspect

- Auth routes/controllers: `src/features/auth`
- Passport/JWT setup: `src/config/passport.ts`
- Token helpers: `src/shared/globals/helpers/token.helper.ts`
- OTP service/helpers: `src/shared/services/otp/otp.service.ts`, `src/shared/globals/helpers/otp.helper.ts`
- Redis token/user caches: `src/shared/services/redis`
- KYC: `src/features/kyc`
- Reports/blocks: `src/features/report`
- Settings/privacy: `src/features/settings`, `src/features/profile`

## Response and data rules

- Return sanitized users through explicit Prisma `omit`/`select` or existing decorators/services.
- Preserve current API response shape through `ResponseHandler`.
- Prefer clear `BadRequestError`, `ForbiddenError`, `NotAuthorizedError`, or `NotFoundError` over raw status responses.
- Treat FCM tokens, social provider ids, and KYC document URLs as sensitive or semi-sensitive data.
