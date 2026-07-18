# Reading Map

Mental model in one paragraph: Keyrail is a tenant-aware API key portal where each organization owns API keys, rotations, and audit logs. The App Router maps pages and API endpoints; client components call React Query hooks; hooks call shared `fetchJson`; API route handlers parse request input and delegate to services; services enforce membership, role/ownership permissions, lifecycle state, and transactions; repositories bind Prisma queries to organization ids; the database schema stores users, organizations, memberships, keys, rotations, and audit entries (`src/app/page.tsx:1-5`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/lib/http/client.ts:9-27`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:43-143`).

## Top 10 Files To Read In Order

1. `package.json`  
   Why now: it names scripts and stack dependencies. Understand scripts before running anything. Explain after reading: why `dev`, `test`, `prisma:migrate`, and `db:seed` are the working loop (`package.json:5-35`).

2. `prisma/schema.prisma`  
   Why now: it defines the domain ledger. Understand users, organizations, memberships, keys, rotations, and audit logs. Explain after reading: why `@@unique([id, organizationId])` matters for tenant isolation (`prisma/schema.prisma:10-143`).

3. `src/app/layout.tsx`  
   Why now: it shows the global React tree and Query provider. Understand that all pages sit under `QueryProvider`. Explain after reading: why React Query is available to client screens (`src/app/layout.tsx:1-21`).

4. `src/app/login/page.tsx` and `src/components/api-keys/LoginForm.tsx`  
   Why now: login is the first user-visible flow. Understand demo credentials, POST to `/api/auth/login`, redirect, and refresh. Explain after reading: what data is sent to the backend and what happens after success (`src/app/login/page.tsx:1-11`, `src/components/api-keys/LoginForm.tsx:28-63`).

5. `src/app/api/auth/login/route.ts` and `src/services/sessionService.ts`  
   Why now: they show auth entry behavior. Understand validation, membership lookup, audit logging, and cookie write. Explain after reading: why membership must be checked before issuing the session (`src/app/api/auth/login/route.ts:14-27`, `src/services/sessionService.ts:35-76`).

6. `src/app/orgs/[orgId]/keys/page.tsx` and `src/components/api-keys/ApiKeyListScreen.tsx`  
   Why now: this is the central product screen. Understand route params, `AppShell`, key list, create form, search, and audit logs. Explain after reading: how one org id flows into all child data calls (`src/app/orgs/[orgId]/keys/page.tsx:4-16`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`).

7. `src/hooks/useApiKeys.ts`  
   Why now: this is the client API adapter for list/create. Understand query keys, filter serialization, mutation POST, and invalidation. Explain after reading: why both key and audit caches are invalidated after create (`src/hooks/useApiKeys.ts:25-59`).

8. `src/app/api/orgs/[orgId]/api-keys/route.ts`  
   Why now: it is a thin public boundary. Understand query validation for GET and body validation for POST. Explain after reading: why validation happens before service calls (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/lib/validation/apiKeySchemas.ts:22-33`).

9. `src/services/apiKeyService.ts`  
   Why now: it is the policy core. Understand permissions, active-key limits, secret generation, transactions, revoke/rotate guards, and response shaping. Explain after reading: how a key creation becomes both an `ApiKey` row and an audit event (`src/services/apiKeyService.ts:70-329`).

10. `src/repositories/apiKeyRepository.ts`  
    Why now: it is the database access shape. Understand where clauses, includes, order, and transaction-compatible database client typing. Explain after reading: why every key read/write binds `organizationId` (`src/repositories/apiKeyRepository.ts:48-192`, `src/lib/db/types.ts:1-3`).

## The 3 Most Important Data Flows

1. Login flow: `LoginForm` posts email and org slug, route validates with `loginSchema`, service checks user/org/membership, writes audit log, route writes signed cookie, UI navigates to org page (`src/components/api-keys/LoginForm.tsx:42-63`, `src/lib/validation/authSchemas.ts:9-17`, `src/app/api/auth/login/route.ts:14-27`, `src/services/sessionService.ts:35-76`, `src/lib/auth/session.ts:79-89`).

2. Create key flow: `CreateApiKeyForm` submits name, description, scopes, and rate limit; hook POSTs to org endpoint; route validates body; service checks permission and active-key count, generates secret material, creates key and audit log in a transaction, returns one-time secret; hook invalidates keys and audit logs (`src/components/api-keys/CreateApiKeyForm.tsx:17-37`, `src/hooks/useApiKeys.ts:45-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/services/apiKeyService.ts:105-165`, `src/lib/security/apiKeys.ts:18-33`).

3. Rotate/revoke flow: key detail screen calls rotate or revoke mutation; hooks call detail endpoints; routes validate branch-specific input; service checks lifecycle permission and current status; repository updates the key and writes rotation/audit history; hook invalidates detail, list, and audit queries (`src/components/api-keys/KeyDetailScreen.tsx:53-63`, `src/hooks/useApiKeyDetails.ts:38-70`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:20-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14-21`, `src/services/apiKeyService.ts:227-327`, `src/repositories/apiKeyRepository.ts:146-190`).

## Pre-Reading Checklist

1. Can I name the business object this app protects? Strong answer: API keys and their metadata/secrets (`prisma/schema.prisma:81-108`).
2. Can I distinguish org membership from platform role? Strong answer: membership is per organization; platform role is on the user (`prisma/schema.prisma:10-20`, `prisma/schema.prisma:43-79`).
3. Can I find the frontend entry wrapper? Strong answer: `src/app/layout.tsx` wraps children in `QueryProvider` (`src/app/layout.tsx:13-18`).
4. Can I find the backend routes? Strong answer: Next route files under `src/app/api` (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`).
5. Can I find the database schema? Strong answer: Prisma schema (`prisma/schema.prisma:1-143`).
6. Can I name the validation library? Strong answer: Zod (`src/lib/validation/apiKeySchemas.ts:7-8`, `package.json:22-23`).
7. Can I name the client cache library? Strong answer: TanStack React Query (`src/components/providers/QueryProvider.tsx:9-26`, `package.json:17-18`).
8. Can I explain one server-side permission gate? Strong answer: `assertOrganizationPermission` and `assertCanManageKeyLifecycle` (`src/lib/auth/permissions.ts:27-68`).
9. Can I find one transaction? Strong answer: key create/update/revoke/rotate use `prisma.$transaction` (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:182-212`, `src/services/apiKeyService.ts:241-263`, `src/services/apiKeyService.ts:284-313`).
10. Can I find tests? Strong answer: Vitest tests in `tests/` cover validation, isolation, auth translation, and lifecycle (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`).

## Red Flags Checklist

- A key query that uses `id` without `organizationId` would violate the tenant pattern (`src/repositories/apiKeyRepository.ts:75-82`, `src/repositories/apiKeyRepository.ts:120-128`).
- A mutation without an audit log would break the security evidence trail (`src/services/apiKeyService.ts:134-146`, `src/services/apiKeyService.ts:195-209`, `src/services/apiKeyService.ts:253-262`, `src/services/apiKeyService.ts:297-310`).
- A route that skips Zod parsing would weaken the public input boundary (`src/app/api/orgs/[orgId]/api-keys/route.ts:16-29`, `src/lib/validation/apiKeySchemas.ts:22-52`).
- A component that stores or renders `secretHash` would expose sensitive internals; current UI renders prefixes and one-time plaintext only after creation/rotation (`src/components/api-keys/ApiKeyTable.tsx:33-58`, `src/components/api-keys/CreateApiKeyForm.tsx:46-50`, `src/components/api-keys/KeyDetailScreen.tsx:93-103`).
- A lifecycle change that treats revoked keys like active keys would conflict with service guards (`src/services/apiKeyService.ts:178-180`, `src/services/apiKeyService.ts:237-239`, `src/services/apiKeyService.ts:278-280`).
- A mutation hook that forgets cache invalidation would leave stale UI after changes (`src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-50`, `src/hooks/useApiKeyDetails.ts:64-67`).
- A session change that trusts unsigned cookies would bypass `verifySignedSessionValue` (`src/lib/auth/session.ts:37-53`).
- A permission change that lives only in UI would be bypassable; current permission rules live server-side (`src/lib/auth/permissions.ts:20-68`).
- A broad audit-log endpoint could leak operational history; current repository filters logs by org (`src/repositories/auditLogRepository.ts:29-46`).
- A new feature with no test around validation, tenant isolation, permission, or state transitions would miss the repo's existing test strategy (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`).
