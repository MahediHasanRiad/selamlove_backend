---
name: selamlove-prisma-data
description: Handle SelamLove Prisma schema, migrations, generated client, seeds, and database access safely.
---

# SelamLove Prisma And Data Work

Use this skill for schema changes, migrations, Prisma queries, seed updates, and data-model dependent API changes.

## Workflow

1. Read `prisma/schema.prisma` before changing model or enum behavior.
2. Update schema first for data model changes.
3. Add a migration with `pnpm prisma:migrate` when a real database is available.
4. Run `pnpm prisma:generate` after schema changes.
5. Update application code to import generated types/enums from `@root/generated/prisma`.
6. Update seeds in `src/seeds*` when required for the new model behavior.
7. Verify with `pnpm build` and targeted tests.

## Query rules

- Use `prisma` from `@config/db`.
- Use `prisma.$transaction` for multi-step writes that must stay atomic.
- Use `select`, `include`, or `omit` deliberately. Do not leak `password`, token hashes, reset tokens, OTPs, TOTP secrets, Firebase credentials, or private keys.
- Prefer unique lookups with `findUnique` when the schema guarantees uniqueness.
- Prefer `upsert` for one-per-user preference/config records when that matches existing behavior.
- Keep Prisma-specific reusable methods in `src/shared/services/db`.

## Migration safety

- Do not run destructive migration resets, table drops, or Docker volume deletion without explicit user approval.
- Do not hand-edit generated Prisma client output in `src/generated/prisma`.
- If migrations cannot run because PostgreSQL is unavailable, leave the schema/code consistent and clearly report that migration generation was not performed.

## Current model domains

The schema includes auth, profiles, swipes, matches, messages, subscriptions, reports/blocks, notifications, OTP/2FA, refresh tokens, boosts, sessions, KYC, visibility, and notification preferences.
