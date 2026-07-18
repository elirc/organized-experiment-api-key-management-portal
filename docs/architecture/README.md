# Architecture Overview

This project is a production-style API key management portal built around explicit tenant boundaries, service-layer business rules, and auditability. The app is multi-tenant at the organization level because API key administration is naturally org-scoped, and the code treats that boundary as first-class instead of relying on UI assumptions.

## Top-Level Folders

- `src/app` holds the Next.js app router pages and REST route handlers. Example: `src/app/api/orgs/[orgId]/api-keys/route.ts` is the HTTP edge for listing and creating keys, while `src/app/orgs/[orgId]/keys/[keyId]/page.tsx` mounts the key detail screen.
- `src/components` holds UI composition only. Example: `src/components/api-keys/KeyDetailScreen.tsx` coordinates mutations and renders forms, but it does not own authorization or persistence rules.
- `src/hooks` holds React Query data access for the browser. Example: `src/hooks/useApiKeyDetails.ts` calls `/api/orgs/[orgId]/api-keys/[keyId]` and invalidates cache entries after rotate or revoke mutations.
- `src/lib` holds cross-cutting infrastructure. Example: `src/lib/auth/session.ts` signs and verifies the session cookie, `src/lib/auth/permissions.ts` owns the RBAC matrix, and `src/lib/validation/apiKeySchemas.ts` defines the server-side Zod boundary.
- `src/services` is the business-logic layer. Example: `src/services/apiKeyService.ts` owns creation limits, ownership-aware lifecycle checks, transaction boundaries, and audit-log writes.
- `src/repositories` is the database access layer. Example: `src/repositories/apiKeyRepository.ts` contains the tenant-scoped Prisma queries for `findById()`, `updateConfiguration()`, `revoke()`, and `rotate()`.
- `prisma` holds the relational schema and seed path. `prisma/schema.prisma` defines users, org memberships, API keys, rotations, and audit logs; `prisma/seed.ts` seeds demo users and a starter key.
- `tests` holds focused architecture tests. The files `tests/auth-permissions.test.ts`, `tests/validation-boundary.test.ts`, `tests/state-transition.test.ts`, and `tests/data-isolation.test.ts` each pin down one failure mode this app is designed to avoid.

## Layering Rule

Requests move from page or hook to route to validation to service to repository to Prisma. The important boundary is that business rules live in services, not in React components or route files. For example:

- `src/components/api-keys/CreateApiKeyForm.tsx` collects input and calls `useCreateApiKey()`.
- `src/hooks/useApiKeys.ts` performs the POST to `/api/orgs/[orgId]/api-keys`.
- `src/app/api/orgs/[orgId]/api-keys/route.ts` validates the body with `createApiKeySchema.parse()`.
- `src/services/apiKeyService.ts` applies the active-key cap, permission checks, secret generation, and audit log transaction.
- `src/repositories/apiKeyRepository.ts` and `src/repositories/auditLogRepository.ts` execute the actual database writes.

## Stack Choice

- Next.js + React: app router pages plus route handlers.
- TypeScript: shared types across routes, services, repositories, and hooks.
- PostgreSQL + Prisma: chosen because the domain has relationship-heavy records and transaction-heavy writes; `prisma/schema.prisma` and `src/services/apiKeyService.ts` are the clearest places to see why.
- Zod: explicit request validation in `src/lib/validation`.
- React Query: browser-side cache and mutation orchestration in `src/hooks`.
- REST APIs: chosen over tRPC so the request boundary stays obvious in file paths like `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts`.
