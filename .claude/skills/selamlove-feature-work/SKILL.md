---
name: selamlove-feature-work
description: Add or modify SelamLove API features using the project's Express, controller, route, Zod, Prisma, and response patterns.
---

# SelamLove Feature Work

Use this skill when adding endpoints, modifying controllers, introducing feature modules, or changing request/response behavior.

## Workflow

1. Locate the feature module under `src/features/<feature>`.
2. Match the local structure: routes in `<feature>.routes.ts`, controllers in `controllers/`, schemas in `schemas/`.
3. Add or update a Zod schema for request bodies when input is accepted.
4. Implement a class-based controller with `execute(req, res): Promise<Response>`.
5. Decorate async handlers with `@catchAsync()`.
6. Add `@zodValidation(schema)` for validated request bodies.
7. Register the controller in the feature route file.
8. Mount a new feature in `src/routes.ts` only when the feature module is new.
9. Verify with `pnpm lint`, `pnpm test`, or `pnpm build` as appropriate.

## Controller pattern

Follow this shape:

```ts
export class ExampleController {
  @catchAsync()
  @zodValidation(exampleSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    // Validate auth, read req.body/params/query, call services or prisma.
    return ResponseHandler.success(res, {
      message: '...',
      data,
    });
  }
}
```

Use `ResponseHandler.created`, `ResponseHandler.updated`, or the nearest existing helper that matches the operation.

## Route pattern

- Use `express.Router()`.
- Keep routes grouped under the feature prefix already used by the feature class.
- Add `requireAuth` for user-specific or private data.
- Add existing rate limiters for auth-sensitive flows.
- Register class methods as `Controller.prototype.execute` to match the current project style.

## Project rules

- Prefer aliases like `@feature/*`, `@global/*`, `@service/*`, `@config/*`, and `@root/*`.
- Throw `BadRequestError`, `NotAuthorizedError`, `ForbiddenError`, or `NotFoundError` instead of manually sending error responses.
- Never return passwords, tokens, TOTP secrets, OTP codes, private keys, or refresh token hashes.
- Keep repeated business logic out of controllers; move it into `src/shared/services`.
- Keep response payloads explicit with Prisma `select`, `include`, or `omit`.
