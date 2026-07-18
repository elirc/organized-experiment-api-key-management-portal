# Architectural Cartographer Journal

First-pass mental model: Keyrail is an internal security-style portal for managing organization-scoped API keys. Login validates a demo user and organization membership, writes a signed cookie, and redirects to org pages; the key list and key detail screens use React Query hooks; hooks call REST-shaped Next API routes; routes validate input with Zod and run through shared auth/error wrappers; services enforce permissions, state transitions, transactions, and audit logs; repositories perform tenant-bound Prisma queries against users, organizations, memberships, API keys, rotations, and audit logs (`src/components/api-keys/LoginForm.tsx:42-63`, `src/app/api/auth/login/route.ts:14-27`, `src/lib/auth/session.ts:31-89`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/hooks/useApiKeyDetails.ts:31-70`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/lib/auth/withAuth.ts:19-30`, `src/lib/http/route-handler.ts:16-24`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:43-143`).

Important discoveries:

- Tenant isolation is the load-bearing theme: the schema has a compound unique key on API key id plus organization id, and repository reads/writes bind `organizationId` repeatedly (`prisma/schema.prisma:105-107`, `src/repositories/apiKeyRepository.ts:49-82`, `src/repositories/apiKeyRepository.ts:120-190`).
- Security-sensitive mutations are transactional with audit logging for create, update, revoke, and rotate (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:182-212`, `src/services/apiKeyService.ts:241-263`, `src/services/apiKeyService.ts:284-313`).
- The UI intentionally displays prefixes and one-time secrets, not stored secrets or hashes (`src/components/api-keys/ApiKeyTable.tsx:13-67`, `src/components/api-keys/CreateApiKeyForm.tsx:46-50`, `src/lib/security/apiKeys.ts:18-33`).
- Tests cover selected risk boundaries: validation, tenant binding, authorization error translation, and revoked-key transition guards (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`).

Why these files were chosen as teaching anchors:

- `src/app/layout.tsx` shows global providers and app metadata (`src/app/layout.tsx:1-21`).
- `src/components/api-keys/ApiKeyListScreen.tsx` is the clearest feature composition point (`src/components/api-keys/ApiKeyListScreen.tsx:18-55`).
- `src/components/api-keys/KeyDetailScreen.tsx` is the most complex client screen because it updates, rotates, revokes, and filters audit logs (`src/components/api-keys/KeyDetailScreen.tsx:19-180`).
- `src/hooks/useApiKeys.ts` and `src/hooks/useApiKeyDetails.ts` show React Query keys, fetches, mutations, and invalidation (`src/hooks/useApiKeys.ts:25-59`, `src/hooks/useApiKeyDetails.ts:31-70`).
- API route files are thin by design, which makes them good boundary examples (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:14-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14-21`).
- `apiKeyService` is the main policy desk for lifecycle decisions (`src/services/apiKeyService.ts:70-329`).
- `permissions.ts` centralizes role and ownership rules (`src/lib/auth/permissions.ts:12-68`).
- `schema.prisma` is the domain ledger (`prisma/schema.prisma:10-143`).

Where a junior might get confused:

- Next App Router page params are awaited promises in this codebase (`src/app/orgs/[orgId]/keys/page.tsx:4-15`, `src/app/orgs/[orgId]/keys/[keyId]/page.tsx:4-16`).
- The UI has permission copy, but real authorization happens server-side in services and permission guards (`src/components/api-keys/ApiKeyListScreen.tsx:38-42`, `src/services/apiKeyService.ts:71-108`, `src/lib/auth/permissions.ts:27-68`).
- React Query invalidation is why mutation results appear after create/update/rotate/revoke (`src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-50`, `src/hooks/useApiKeyDetails.ts:64-67`).

Where a mid-level engineer should slow down:

- The API contract is split across frontend TypeScript response types, Zod request schemas, route handlers, service response shapes, and Prisma models (`src/types/api.ts:31-113`, `src/lib/validation/apiKeySchemas.ts:22-52`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:151-165`, `prisma/schema.prisma:81-143`).
- `assertCanManageKeyLifecycle` has ownership logic that affects only developer roles, so changing role capabilities requires tests around both role and creator identity (`src/lib/auth/permissions.ts:45-68`, `tests/state-transition.test.ts:28-56`).
- Transactions pair state changes with audit entries, so any new mutation should preserve that pattern (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:241-263`, `src/services/apiKeyService.ts:284-313`).

Where a senior engineer should be skeptical:

- The demo login flow has no password or external identity provider; it validates membership but is not production authentication (`src/components/api-keys/LoginForm.tsx:28-63`, `src/app/api/auth/login/route.ts:14-27`, `src/services/sessionService.ts:35-76`).
- Session cookies are signed and HTTP-only, but the payload does not include an expiration check beyond cookie `maxAge`, and no CSRF token pattern is present for mutating POST/PATCH routes (`src/lib/auth/session.ts:31-89`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:20-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14-21`).
- Hashing uses a plain SHA-256 hash for generated API key secrets; that is fast and deterministic, but a production credential verifier would usually include a keyed hash or stronger secret-storage strategy depending on threat model (`src/lib/security/apiKeys.ts:18-33`).
- The UI does not conditionally hide forbidden lifecycle buttons by role; the server blocks actions, but user experience could be clearer (`src/components/api-keys/KeyDetailScreen.tsx:97-103`, `src/lib/auth/permissions.ts:20-68`).

Use checkpoints by first writing your answer from memory, then grading whether you named concrete files, described the direction of calls, included the security boundary, and noticed what can fail. Good answers should sound like a maintainer tracing a real incident, not like someone reciting folder names.
