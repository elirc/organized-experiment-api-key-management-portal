# Senior Engineer Guide

## Architectural Critique

Scores use 1 as weak and 5 as strong.

- Scalability: 3/5. The code has clear service/repository separation and org-scoped indexes, but list endpoints fetch up to all keys without pagination except audit logs capped at 100 (`src/services/apiKeyService.ts:70-92`, `src/repositories/apiKeyRepository.ts:49-72`, `src/repositories/auditLogRepository.ts:29-46`, `prisma/schema.prisma:106-107`, `prisma/schema.prisma:141-142`).
- TypeScript discipline: 4/5. Shared response types, auth types, Prisma enums, and Zod schemas are strong; the gap is that service return types are mostly inferred and not explicitly exported as contracts (`src/types/api.ts:1-113`, `src/types/auth.ts:1-21`, `src/lib/validation/apiKeySchemas.ts:1-52`, `src/services/apiKeyService.ts:70-329`).
- Separation of concerns: 4/5. Routes validate/delegate, services decide, repositories query, hooks fetch, and components render; `KeyDetailScreen` is the one component that mixes several lifecycle interactions and could eventually split (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `src/hooks/useApiKeyDetails.ts:31-70`, `src/components/api-keys/KeyDetailScreen.tsx:19-181`).
- Testability: 3/5. Boundary tests exist, but there are no component tests, no integration tests against a test database, and no direct tests for create/rotate transaction audit coupling (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`, `src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:284-313`).
- Maintainability: 4/5. File responsibilities are clear, comments identify ownership, and patterns repeat consistently; missing setup docs, no root README, and no `.env.example` in this export reduce onboarding quality (`src/components/api-keys/ApiKeyListScreen.tsx:3-8`, `src/services/apiKeyService.ts:1-6`, `package.json:5-15`, `src/lib/env.ts:9-13`).
- Security posture: 3/5. Strong tenant binding, signed HTTP-only cookies, server-side permission checks, and audit logs are present; production gaps include demo login without password/IdP, no CSRF token pattern for cookie-auth mutations, and plain SHA-256 hashing for generated secrets (`src/repositories/apiKeyRepository.ts:75-82`, `src/lib/auth/session.ts:37-89`, `src/lib/auth/permissions.ts:20-68`, `src/services/apiKeyService.ts:118-149`, `src/components/api-keys/LoginForm.tsx:28-63`, `src/lib/security/apiKeys.ts:18-33`).
- Performance: 3/5. React Query stale time and disabled window refetch avoid some churn; list queries are sorted and indexed, but search uses case-insensitive contains and no pagination (`src/components/providers/QueryProvider.tsx:15-20`, `src/repositories/apiKeyRepository.ts:49-72`, `prisma/schema.prisma:106-107`).

## Performance Audit

Finding: API key list lacks pagination, so one organization with many historical keys can produce a large response even though the table renders every row (`src/repositories/apiKeyRepository.ts:49-72`, `src/components/api-keys/ApiKeyTable.tsx:18-64`). Corrected direction:

```ts
// Add pageSize/cursor to listApiKeysQuerySchema near src/lib/validation/apiKeySchemas.ts:22-25.
export const listApiKeysQuerySchema = z.object({
  status: z.enum(["ACTIVE", "REVOKED"]).optional(),
  search: z.string().trim().max(80).optional(),
  take: z.coerce.number().int().min(1).max(100).default(50), // Bound response size.
  cursor: z.string().optional() // Continue from last seen id.
});
```

Finding: key detail fetches all org audit logs and filters by `targetId` in the client, which is acceptable for 100 logs but imprecise as audit volume grows (`src/components/api-keys/KeyDetailScreen.tsx:23-24`, `src/components/api-keys/KeyDetailScreen.tsx:178`, `src/repositories/auditLogRepository.ts:29-46`). Corrected direction:

```ts
// Add a target filter to the audit route/repository instead of filtering in KeyDetailScreen.
return db.auditLog.findMany({
  where: { organizationId, targetId: keyId }, // Database does the selection.
  orderBy: { occurredAt: "desc" },
  take: 100
});
```

## Security Audit

Finding: demo login validates membership but does not authenticate with a password or external identity provider (`src/components/api-keys/LoginForm.tsx:28-63`, `src/services/sessionService.ts:35-76`). Corrected direction:

```ts
// Replace demo email-only login with credential or IdP verification before sessionService.login creates a session.
const verifiedIdentity = await identityProvider.verify(request); // Prove user control.
const session = await sessionService.login({
  email: verifiedIdentity.email,
  organizationSlug: input.organizationSlug
});
```

Finding: cookie-authenticated mutating endpoints do not show an explicit CSRF token check (`src/lib/auth/session.ts:79-89`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:20-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14-21`). Corrected direction:

```ts
// Add to withAuth or a mutation-specific wrapper.
const csrfHeader = request.headers.get("x-csrf-token");
if (!csrfHeader || csrfHeader !== expectedTokenFromSession) {
  throw new AuthorizationError("Invalid CSRF token.");
}
```

Finding: generated API key secrets are SHA-256 hashed without a server-side pepper or slow verification strategy (`src/lib/security/apiKeys.ts:18-33`). Corrected direction:

```ts
// Use a keyed hash if you need fast lookup but want database-only compromise to be less useful.
export function hashApiKeySecret(secret: string) {
  return createHmac("sha256", env.API_KEY_PEPPER).update(secret).digest("hex");
}
```

## TypeScript Discipline Review

Strong: route params, component props, API response shapes, auth types, Prisma enums, and Zod schemas are typed (`src/app/orgs/[orgId]/keys/page.tsx:4-15`, `src/components/api-keys/ApiKeyTable.tsx:9-11`, `src/types/api.ts:1-113`, `src/types/auth.ts:1-21`, `src/lib/validation/apiKeySchemas.ts:1-52`). Improve: export inferred schema input types from Zod and use them in services to reduce parallel type drift (`src/services/apiKeyService.ts:18-38`, `src/lib/validation/apiKeySchemas.ts:27-52`).

```ts
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>; // Source type from runtime schema.
export type UpdateApiKeyInput = z.infer<typeof updateApiKeySchema>; // Avoid duplicated service-local shape.
```

## Custom Abstractions Inventory

- `withRouteHandling`: route error translation wrapper (`src/lib/http/route-handler.ts:16-24`, `src/lib/http/responses.ts:20-58`).
- `withAuth`: authenticated route wrapper that resolves `actor` (`src/lib/auth/withAuth.ts:19-30`).
- `fetchJson`: browser fetch wrapper for consistent API response/error parsing (`src/lib/http/client.ts:9-27`).
- `QueryProvider`: stable React Query client provider (`src/components/providers/QueryProvider.tsx:12-26`).
- Repositories: persistence abstraction over Prisma for transaction-compatible calls (`src/repositories/apiKeyRepository.ts:48-192`, `src/lib/db/types.ts:1-3`).
- Service objects: business-rule modules for session, keys, and audit logs (`src/services/sessionService.ts:34-82`, `src/services/apiKeyService.ts:70-329`, `src/services/auditLogService.ts:13-22`).

## Testing Assessment And One Runnable Test

Existing tests cover validation failure, tenant binding, auth error response, and revoked-key conflict (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`). A risky untested behavior is that session verification rejects tampered signed cookies. The following is a **proposed new file** `tests/session-signature.test.ts` (it does not exist in the repo yet). Two caveats verified by reading the imports: `src/lib/auth/session.ts:11` imports `env`, and `src/lib/env.ts:15-19` calls `envSchema.parse(...)` at module load, so this test throws on import unless `DATABASE_URL` (a valid URL) and a 32+ character `SESSION_SECRET` are set in the shell, or you add `vi.mock("@/lib/env", () => ({ env: { SESSION_SECRET: "x".repeat(32) } }))`; `session.ts:13` also imports the Prisma client, so `npm run prisma:generate` must have run. Not run here (needs deps); a dependency-free equivalent of the same assertions was run — see `docs/learning/testing-rationale.md`.

```ts
import { describe, expect, it } from "vitest";

import { createSignedSessionValue, verifySignedSessionValue } from "@/lib/auth/session";

describe("signed session cookies", () => {
  it("rejects payload tampering after a cookie is signed", () => {
    const value = createSignedSessionValue({
      userId: "user_1",
      activeOrganizationId: "org_1",
      issuedAt: Date.now()
    });
    const [encoded, signature] = value.split(".");
    const tamperedPayload = Buffer.from(JSON.stringify({
      userId: "user_2",
      activeOrganizationId: "org_1",
      issuedAt: Date.now()
    })).toString("base64url");

    expect(() => verifySignedSessionValue(`${tamperedPayload}.${signature}`)).toThrow();
    expect(encoded).not.toBe(tamperedPayload);
  });
});
```

This test targets `createSignedSessionValue` and `verifySignedSessionValue`, whose signatures are built from the encoded payload (`src/lib/auth/session.ts:19-53`).

## Bug Injection Exercise

Do not modify production code. Use these as review/debug drills.

1. Symptom: Acme user can open a Globex key detail URL if they guess a key id. Test scenario: repository lookup omits `organizationId`; expected failure is a data leak; compare against current tenant-bound lookup (`src/repositories/apiKeyRepository.ts:75-82`, `tests/data-isolation.test.ts:5-27`).
2. Symptom: after creating a key, audit log does not update until full page reload. Test scenario: remove audit invalidation from create hook; expected stale audit UI (`src/hooks/useApiKeys.ts:54-57`, `src/components/api-keys/ApiKeyListScreen.tsx:50-52`).
3. Symptom: revoked key can be rotated and returns a new secret. Test scenario: bypass status guard; expected `ConflictError` (`src/services/apiKeyService.ts:278-280`).
4. Symptom: API returns 500 instead of 400 for invalid scopes. Test scenario: remove route wrapper or Zod error translation; expected validation error response (`src/lib/http/route-handler.ts:16-24`, `src/lib/http/responses.ts:34-44`, `src/lib/validation/apiKeySchemas.ts:27-33`).
5. Symptom: developer rotates another user's production key. Test scenario: weaken ownership check; expected authorization error (`src/lib/auth/permissions.ts:45-68`).

## Git History Learning Exercise

This repository now has git history, but only a single import commit ("Import api-key-management-portal from Organized Desktop"; checked with `git log --oneline`), so the original evolution of the code is still not recoverable from history. Practice with these realistic (invented, not real) commit messages:

1. `Add org-scoped API key repository queries`: implies tenant isolation became a deliberate persistence rule (`src/repositories/apiKeyRepository.ts:49-82`).
2. `Introduce signed session cookie wrapper`: implies auth moved out of route files into reusable session helpers (`src/lib/auth/session.ts:31-101`, `src/lib/auth/withAuth.ts:19-30`).
3. `Write audit log entries inside key lifecycle transactions`: implies incident traceability became part of mutation correctness (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:241-313`).
4. `Move request validation to Zod schemas`: implies public input handling became centralized (`src/lib/validation/apiKeySchemas.ts:22-52`, `src/lib/validation/authSchemas.ts:9-17`).
5. `Add React Query invalidation after key mutations`: implies client state was previously stale after writes (`src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-67`).

## If I Owned This Codebase

- Add root setup README or Docker Compose for PostgreSQL: effort S, impact high, because `src/lib/env.ts:10` requires a `DATABASE_URL` but no `.env.example` and no database startup path ship in this export (`src/lib/env.ts:9-13`, `package.json:12-14`).
- Add pagination/filtering for keys and target-filtered audit logs: effort M, impact high for scale (`src/repositories/apiKeyRepository.ts:49-72`, `src/repositories/auditLogRepository.ts:29-46`).
- Add production authentication plan: effort L, impact critical, because current login is demo email/org selection (`src/components/api-keys/LoginForm.tsx:28-63`, `src/services/sessionService.ts:35-76`).
- Add CSRF protection for cookie-auth mutating routes: effort M, impact high (`src/lib/auth/session.ts:79-89`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`).
- Split `KeyDetailScreen` into detail summary, lifecycle actions, configuration form, rotations, and audit sections: effort M, impact medium (`src/components/api-keys/KeyDetailScreen.tsx:19-181`).
- Generate service input types from Zod schemas: effort S, impact medium (`src/services/apiKeyService.ts:18-38`, `src/lib/validation/apiKeySchemas.ts:27-52`).
- Add integration tests for create/rotate/revoke audit coupling: effort M, impact high (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:241-313`).

## Senior Socratic Checkpoint

1. Which invariant would you protect hardest during refactors?
2. Which endpoint worries you most in production and why?
3. Where is the current scale ceiling?
4. What test would catch a missing audit transaction?
5. How would you migrate from demo auth to real auth?
6. What TypeScript drift can happen between Zod and service-local types?
7. What should an incident responder be able to learn from this system?
8. Which UI action should become role-aware first?

How to self-grade: strong answers prioritize tenant isolation and audit correctness (`prisma/schema.prisma:105-107`, `src/services/apiKeyService.ts:118-149`), identify demo login and cookie-mutating routes (`src/components/api-keys/LoginForm.tsx:28-63`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`), mention pagination/audit filtering (`src/repositories/apiKeyRepository.ts:49-72`, `src/repositories/auditLogRepository.ts:29-46`), propose transaction tests, name IdP/password verification before cookie issue (`src/app/api/auth/login/route.ts:14-27`), cite duplicated input shapes (`src/services/apiKeyService.ts:18-38`, `src/lib/validation/apiKeySchemas.ts:27-52`), connect rotations/audit entries (`prisma/schema.prisma:110-143`), and point at lifecycle buttons (`src/components/api-keys/KeyDetailScreen.tsx:97-103`).
