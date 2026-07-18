# Mid-Level Engineer Guide

## Architecture Diagram

```text
Browser
  -> Next page: /login or /orgs/[orgId]/keys
  -> Client component: LoginForm / ApiKeyListScreen / KeyDetailScreen
  -> React Query hook: useApiKeys / useApiKeyDetail / useRotateApiKey / useAuditLogs
  -> fetchJson: consistent { data } or { error } parsing
  -> Next API route: src/app/api/**/route.ts
  -> withRouteHandling + withAuth
  -> Zod schema
  -> service: sessionService / apiKeyService / auditLogService
  -> permission helpers
  -> repository
  -> Prisma Client
  -> PostgreSQL tables: User, Organization, OrganizationMembership, ApiKey, ApiKeyRotation, AuditLog
```

Each arrow is evidenced by actual calls: pages render components (`src/app/login/page.tsx:3-10`, `src/app/orgs/[orgId]/keys/page.tsx:11-15`), components call hooks (`src/components/api-keys/ApiKeyListScreen.tsx:18-24`, `src/components/api-keys/KeyDetailScreen.tsx:19-23`), hooks call `fetchJson` (`src/hooks/useApiKeys.ts:36-53`, `src/hooks/useApiKeyDetails.ts:31-63`), `fetchJson` parses the shared response shape (`src/lib/http/client.ts:9-27`), routes wrap handlers (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/lib/auth/withAuth.ts:19-30`), services call repositories and permission helpers (`src/services/apiKeyService.ts:70-329`), repositories call Prisma (`src/repositories/apiKeyRepository.ts:48-192`), and Prisma models define the data (`prisma/schema.prisma:43-143`).

## TypeScript Type System Deep Dive

The codebase uses several kinds of contracts:

- Runtime request contracts: Zod schemas reject malformed query/body input at route boundaries (`src/lib/validation/apiKeySchemas.ts:22-52`, `src/lib/validation/authSchemas.ts:9-17`).
- Client response contracts: `ApiKeyListItem`, `ApiKeyDetail`, `CreatedApiKeyResponse`, `RotateApiKeyResponse`, and `AuditLogItem` describe what hooks expect from API responses (`src/types/api.ts:31-113`).
- Auth contracts: `SessionPayload` is cookie payload shape, and `AuthenticatedActor` is resolved server-side from the cookie and database (`src/types/auth.ts:3-15`, `src/lib/auth/session.ts:55-77`).
- Database contracts: Prisma models and enums define persisted shape and generated enum types used in UI/schema code (`prisma/schema.prisma:10-143`, `src/components/api-keys/CreateApiKeyForm.tsx:9-24`, `src/lib/validation/apiKeySchemas.ts:7-31`).
- Repository transaction contracts: `DatabaseClient = PrismaClient | Prisma.TransactionClient` allows the same repository functions to run inside and outside transactions (`src/lib/db/types.ts:1-3`, `src/services/apiKeyService.ts:118-149`).

Important nuance: the frontend type `CreatedApiKeyResponse["secret"]` ties local UI state to the API response contract, so if the backend changes one-time secret shape, TypeScript points to the form state (`src/components/api-keys/CreateApiKeyForm.tsx:13-19`, `src/types/api.ts:66-80`).

## State Management Deep Dive

State has three homes:

- Local form state: `CreateApiKeyForm` owns `name`, `description`, rate-limit fields, selected scopes, and latest one-time secret because those values belong to one form interaction (`src/components/api-keys/CreateApiKeyForm.tsx:17-37`).
- Server cache state: `useApiKeys` owns fetched key lists with query keys that include org id and filters (`src/hooks/useApiKeys.ts:25-42`).
- Mutation side effects: create/update/rotate mutations invalidate query keys after success to refetch stale server state (`src/hooks/useApiKeys.ts:45-59`, `src/hooks/useApiKeyDetails.ts:38-70`).

For an API-key cabinet analogy: the form is your temporary clipboard, React Query is the front-desk inventory printout, and the database is the vault ledger. You throw away or refresh the clipboard/printout when the vault changes (`src/components/api-keys/CreateApiKeyForm.tsx:26-37`, `src/hooks/useApiKeys.ts:54-57`, `src/services/apiKeyService.ts:118-149`).

## API Contract Map

- `POST /api/auth/login`: request `{ email, organizationSlug }`, response session view, side effect signed cookie (`src/components/api-keys/LoginForm.tsx:48-56`, `src/lib/validation/authSchemas.ts:9-17`, `src/app/api/auth/login/route.ts:14-27`, `src/services/sessionService.ts:35-76`).
- `GET /api/me`: response actor plus visible organizations (`src/hooks/useSession.ts:14-19`, `src/app/api/me/route.ts:11-24`, `src/types/api.ts:15-29`).
- `GET /api/orgs/[orgId]/api-keys`: optional `status` and `search`, response `ApiKeyListItem[]` (`src/hooks/useApiKeys.ts:25-42`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-24`, `src/types/api.ts:31-49`).
- `POST /api/orgs/[orgId]/api-keys`: request `createApiKeySchema`, response created key plus one-time secret (`src/hooks/useApiKeys.ts:45-53`, `src/lib/validation/apiKeySchemas.ts:27-33`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/types/api.ts:66-80`).
- `GET /api/orgs/[orgId]/api-keys/[keyId]`: response key detail plus recent rotations (`src/hooks/useApiKeyDetails.ts:31-35`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:14-18`, `src/types/api.ts:51-64`).
- `PATCH /api/orgs/[orgId]/api-keys/[keyId]`: discriminated `update` or `revoke` request (`src/hooks/useApiKeyDetails.ts:14-29`, `src/lib/validation/apiKeySchemas.ts:35-49`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:20-32`).
- `POST /api/orgs/[orgId]/api-keys/[keyId]/rotate`: optional reason, response rotated key plus one-time secret (`src/hooks/useApiKeyDetails.ts:55-70`, `src/lib/validation/apiKeySchemas.ts:51-52`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14-21`, `src/types/api.ts:82-94`).
- `GET /api/orgs/[orgId]/audit-logs`: response latest org audit entries (`src/hooks/useAuditLogs.ts:14-19`, `src/app/api/orgs/[orgId]/audit-logs/route.ts:11-16`, `src/types/api.ts:96-113`).

## Component Interaction Map

`OrganizationKeysPage` passes `orgId` into `AppShell` and `ApiKeyListScreen` (`src/app/orgs/[orgId]/keys/page.tsx:4-16`). `ApiKeyListScreen` owns search text, calls `useApiKeys` and `useAuditLogs`, renders `CreateApiKeyForm`, `ApiKeyTable`, and `AuditLogTable` (`src/components/api-keys/ApiKeyListScreen.tsx:18-55`). `ApiKeyTable` links each key to `/orgs/${organizationId}/keys/${apiKey.id}` (`src/components/api-keys/ApiKeyTable.tsx:30-36`). `ApiKeyDetailPage` passes `orgId` and `keyId` to `KeyDetailScreen` (`src/app/orgs/[orgId]/keys/[keyId]/page.tsx:4-16`). `KeyDetailScreen` reads details, mutates update/revoke/rotate, and filters audit log entries by `targetId === keyId` (`src/components/api-keys/KeyDetailScreen.tsx:19-180`).

## Full-Stack Feature Trace: Create API Key

1. UI form gathers name, description, scopes, and rate limit; the submit handler calls `createMutation.mutateAsync` and stores the returned secret in `latestSecret` (`src/components/api-keys/CreateApiKeyForm.tsx:17-37`).
2. The hook POSTs to `/api/orgs/${organizationId}/api-keys` and invalidates key/audit queries after success (`src/hooks/useApiKeys.ts:45-59`).
3. `fetchJson` adds JSON headers, disables fetch cache, parses `{ data }` or `{ error }`, and throws on non-OK responses (`src/lib/http/client.ts:9-27`).
4. The POST route resolves the authenticated actor through `withAuth`, parses `createApiKeySchema`, and calls `apiKeyService.createApiKey` (`src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/lib/auth/withAuth.ts:19-30`, `src/lib/validation/apiKeySchemas.ts:27-33`).
5. The service checks membership and create permission, enforces an active-key limit of 25, generates key material, creates the key, writes an audit log in the same transaction, and returns created metadata plus one-time plaintext secret (`src/services/apiKeyService.ts:105-165`, `src/lib/security/apiKeys.ts:22-33`).
6. The repository creates the `ApiKey` row and includes creator metadata (`src/repositories/apiKeyRepository.ts:109-118`).
7. Prisma persists the key fields defined in the schema, including organization id, prefix, secret hash, scopes, rate limit, creator, and status (`prisma/schema.prisma:81-108`).
8. The UI refreshes via invalidated React Query cache and displays the one-time secret box (`src/hooks/useApiKeys.ts:54-57`, `src/components/api-keys/CreateApiKeyForm.tsx:46-50`).

## Diff Reading Exercise

Hypothetical change: "Allow developers to revoke their own keys."

Read the diff in this order:

1. Check permission enum and role map: `apiKeys:revoke` is currently absent from `DEVELOPER` (`src/lib/auth/permissions.ts:12-24`).
2. Check ownership guard: developers are allowed to manage only keys they created, but this guard only runs after the role permission passes (`src/lib/auth/permissions.ts:45-68`).
3. Check revoke service: it calls `assertCanManageKeyLifecycle(..., "apiKeys:revoke")` and rejects already revoked keys (`src/services/apiKeyService.ts:227-265`).
4. Check tests: current lifecycle test covers already revoked conflict, not developer ownership for revoke (`tests/state-transition.test.ts:20-58`).
5. Strong review expectation: ask for tests proving a developer can revoke their own key, cannot revoke another developer's key, and auditor still cannot revoke (`src/lib/auth/permissions.ts:20-68`, `src/services/apiKeyService.ts:227-265`).

## Non-Obvious Patterns

- Thin route handlers are intentional: routes validate and delegate; services own business rules (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`).
- Query keys include org id to prevent cross-tenant cache mixing in the client (`src/hooks/useApiKeys.ts:36-42`, `src/hooks/useApiKeyDetails.ts:31-35`, `src/hooks/useAuditLogs.ts:14-18`).
- Revoke is represented as a `PATCH` branch rather than a delete route, because the key remains as auditable metadata (`src/lib/validation/apiKeySchemas.ts:35-49`, `src/services/apiKeyService.ts:227-265`, `prisma/schema.prisma:22-25`).
- Rotation is a dedicated endpoint because replacing credential material is a security event with its own audit/rotation history (`src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14-21`, `src/repositories/apiKeyRepository.ts:161-190`).

## Mid-Level Socratic Checkpoint

1. Why are Zod schemas and TypeScript response types both needed?
2. Which layer owns tenant isolation?
3. Which layer owns role permission decisions?
4. Why does create key invalidate audit logs?
5. Why is rotate not just a generic PATCH?
6. What test would you add before changing developer permissions?
7. What should happen if a revoked key is rotated?
8. Where would you add a new "expires soon" filter?

How to self-grade: strong answers distinguish runtime and compile-time contracts (`src/lib/validation/apiKeySchemas.ts:22-52`, `src/types/api.ts:31-113`), name repository and schema tenant binding (`src/repositories/apiKeyRepository.ts:49-82`, `prisma/schema.prisma:105-107`), name permission helpers (`src/lib/auth/permissions.ts:27-68`), connect audit invalidation to create side effects (`src/hooks/useApiKeys.ts:54-57`, `src/services/apiKeyService.ts:134-146`), explain rotation history (`src/repositories/apiKeyRepository.ts:161-190`), propose role/ownership tests, cite conflict guards (`src/services/apiKeyService.ts:278-280`), and identify hook/query/schema/service/repo changes for filtering (`src/hooks/useApiKeys.ts:25-42`, `src/lib/validation/apiKeySchemas.ts:22-25`, `src/services/apiKeyService.ts:71-92`, `src/repositories/apiKeyRepository.ts:49-72`).
