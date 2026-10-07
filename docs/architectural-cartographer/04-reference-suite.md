# Architecture Reference Suite

## Doc 1: Junior Onboarding Guide

Day one path:

1. Read scripts and dependencies (`package.json:5-35`).
2. Create `.env` by hand (no `.env.example` ships in this export) with `DATABASE_URL` and a long `SESSION_SECRET`, because env validation requires a URL and at least 32 characters (`src/lib/env.ts:9-19`).
3. Run Prisma generate/migrate/seed using scripts (`package.json:12-14`).
4. Start the Next app with `npm run dev` (`package.json:6`).
5. Log in with seeded Acme demo users created by the seed file (`prisma/seed.ts:32-73`, `src/components/api-keys/LoginForm.tsx:28-33`).

Read first: `src/app/layout.tsx`, `src/components/api-keys/LoginForm.tsx`, `src/components/api-keys/ApiKeyListScreen.tsx`, `src/hooks/useApiKeys.ts`, `src/app/api/orgs/[orgId]/api-keys/route.ts`, `src/services/apiKeyService.ts`, `src/repositories/apiKeyRepository.ts`, and `prisma/schema.prisma` (`src/app/layout.tsx:1-21`, `src/components/api-keys/LoginForm.tsx:35-125`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:1-143`).

## Doc 2: Mid-Level Architecture Guide

System boundaries:

- UI composition belongs in components and page files (`src/app/orgs/[orgId]/keys/page.tsx:11-15`, `src/components/api-keys/ApiKeyListScreen.tsx:25-53`).
- Client data ownership belongs in hooks (`src/hooks/useApiKeys.ts:25-59`, `src/hooks/useApiKeyDetails.ts:31-70`).
- HTTP response/error consistency belongs in `fetchJson`, `jsonOk`, `jsonCreated`, and `toErrorResponse` (`src/lib/http/client.ts:9-27`, `src/lib/http/responses.ts:12-58`).
- Auth resolution belongs in `withAuth` and session helpers (`src/lib/auth/withAuth.ts:19-30`, `src/lib/auth/session.ts:55-89`).
- Business rules belong in services (`src/services/apiKeyService.ts:70-329`, `src/services/sessionService.ts:35-82`).
- Persistence belongs in repositories (`src/repositories/apiKeyRepository.ts:48-192`, `src/repositories/auditLogRepository.ts:22-48`).

## Doc 3: Senior Ownership Guide

Technical debt register:

- No root README, `.env.example`, or Docker Compose database setup in this export; setup is reconstructed from scripts/env schema/seed (`package.json:5-15`, `src/lib/env.ts:9-13`, `prisma/seed.ts:1-106`).
- Production auth is not implemented; demo login proves membership but not password/IdP identity (`src/components/api-keys/LoginForm.tsx:28-63`, `src/services/sessionService.ts:35-76`).
- No explicit CSRF token pattern appears around cookie-authenticated mutating routes (`src/lib/auth/session.ts:79-89`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:20-32`).
- Key list lacks pagination; audit log list is capped but key-detail audit filtering happens client-side (`src/repositories/apiKeyRepository.ts:49-72`, `src/repositories/auditLogRepository.ts:29-46`, `src/components/api-keys/KeyDetailScreen.tsx:178`).
- Component tests and database integration tests were not found; existing tests are focused unit/boundary tests (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`).

Upgrade path: preserve tenant-bound repository queries first, preserve transaction-plus-audit behavior second, improve auth/CSRF third, add pagination fourth, and broaden tests around lifecycle security (`src/repositories/apiKeyRepository.ts:75-82`, `src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:241-313`, `src/lib/auth/session.ts:31-101`, `src/repositories/apiKeyRepository.ts:49-72`).

## Doc 4: Code Review Guide

Review order:

1. Public boundary: did route code parse params/query/body with Zod where applicable? (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/lib/validation/apiKeySchemas.ts:22-52`)
2. Auth boundary: does the route use `withAuth` for protected data? (`src/lib/auth/withAuth.ts:19-30`, `src/app/api/orgs/[orgId]/audit-logs/route.ts:11-16`)
3. Permission boundary: does the service call `assertOrganizationPermission` or `assertCanManageKeyLifecycle`? (`src/services/apiKeyService.ts:71-108`, `src/services/apiKeyService.ts:168-280`, `src/lib/auth/permissions.ts:27-68`)
4. Tenant boundary: does the repository bind `organizationId`? (`src/repositories/apiKeyRepository.ts:49-82`, `src/repositories/auditLogRepository.ts:29-46`)
5. Audit boundary: does every sensitive mutation write an audit log in the same transaction? (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:182-212`, `src/services/apiKeyService.ts:241-313`)
6. Client state: do mutations invalidate all relevant query keys? (`src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-67`)
7. Tests: is the risk covered as validation, tenant isolation, permission, or lifecycle? (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`)

## Doc 5: Debugging Guide

For a failed key list:

1. Confirm route URL includes org id from page params (`src/app/orgs/[orgId]/keys/page.tsx:4-15`).
2. Confirm hook builds query string and query key correctly (`src/hooks/useApiKeys.ts:25-42`).
3. Confirm `fetchJson` is throwing a useful message from `{ error }` (`src/lib/http/client.ts:19-27`).
4. Confirm route query parsing and auth wrapper (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-24`, `src/lib/auth/withAuth.ts:19-30`).
5. Confirm service membership/permission (`src/services/apiKeyService.ts:71-76`).
6. Confirm repository org-bound query and search conditions (`src/repositories/apiKeyRepository.ts:49-72`).

For a missing audit entry:

1. Check hook invalidation (`src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-67`).
2. Check service transaction includes `auditLogRepository.create` (`src/services/apiKeyService.ts:134-146`, `src/services/apiKeyService.ts:195-209`, `src/services/apiKeyService.ts:253-262`, `src/services/apiKeyService.ts:297-310`).
3. Check audit repository org filter and `take: 100` ordering (`src/repositories/auditLogRepository.ts:29-46`).

## Doc 6: Change Playbook

To add an end-to-end feature:

1. Start from schema if persisted data changes (`prisma/schema.prisma:1-143`).
2. Add or update Zod request schemas at route boundaries (`src/lib/validation/apiKeySchemas.ts:22-52`).
3. Add shared response types if the UI consumes new response shape (`src/types/api.ts:31-113`).
4. Keep API routes thin and delegate to services (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`).
5. Put permission, lifecycle, and transaction logic in services (`src/services/apiKeyService.ts:70-329`).
6. Put Prisma queries in repositories and bind `organizationId` (`src/repositories/apiKeyRepository.ts:48-192`).
7. Add or update React Query hooks and invalidation (`src/hooks/useApiKeys.ts:25-59`, `src/hooks/useApiKeyDetails.ts:31-70`).
8. Render in components with safe metadata, not hashes/secrets (`src/components/api-keys/ApiKeyTable.tsx:13-67`, `src/components/api-keys/CreateApiKeyForm.tsx:46-50`).
9. Add tests around the highest-risk boundary (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`).

## Doc 7: Interview Walkthrough

Talking points:

- "This is a Next.js API-key management portal with App Router pages and route handlers." Cite pages and routes (`src/app/login/page.tsx:1-11`, `src/app/orgs/[orgId]/keys/page.tsx:1-16`, `src/app/api/orgs/[orgId]/api-keys/route.ts:1-32`).
- "The main domain is organizations, memberships, API keys, rotations, and audit logs." Cite schema (`prisma/schema.prisma:43-143`).
- "Frontend state is split between local form state and React Query server cache." Cite form and hooks (`src/components/api-keys/CreateApiKeyForm.tsx:17-37`, `src/hooks/useApiKeys.ts:25-59`).
- "Security boundaries are server-side: signed cookies, auth wrapper, role/ownership guards, org-bound repository queries, and audit logs." Cite auth, permissions, repositories, services (`src/lib/auth/session.ts:31-89`, `src/lib/auth/withAuth.ts:19-30`, `src/lib/auth/permissions.ts:20-68`, `src/repositories/apiKeyRepository.ts:75-82`, `src/services/apiKeyService.ts:118-149`).
- "If I improved it, I would add production auth, CSRF protection, pagination, target-filtered audit logs, and broader integration tests." Cite current gaps (`src/components/api-keys/LoginForm.tsx:28-63`, `src/lib/auth/session.ts:79-89`, `src/repositories/apiKeyRepository.ts:49-72`, `src/components/api-keys/KeyDetailScreen.tsx:178`, `tests/validation-boundary.test.ts:5-20`).
