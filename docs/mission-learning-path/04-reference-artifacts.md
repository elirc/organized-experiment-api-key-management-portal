# Mission 25: Write the Docs That Don't Exist

**Tier:** Senior  
**Time Estimate:** 90 minutes  
**Goal:** Turn active training into reusable workflow references.  
**The Concept:** Documentation is a reusable map through the key facility; it should help someone act safely, not just admire the architecture.  
**Design Intent Before You Read the Code:** The action references below are grounded in scripts, env, pages, hooks, routes, services, repositories, schema, and tests (`package.json:5-35`, `src/lib/env.ts:9-13`, `src/app/orgs/[orgId]/keys/page.tsx:1-16`, `src/hooks/useApiKeys.ts:1-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:1-32`, `src/services/apiKeyService.ts:1-329`, `src/repositories/apiKeyRepository.ts:1-192`, `prisma/schema.prisma:1-143`, `tests/data-isolation.test.ts:1-27`).  
**Find It In The Code:** Use these references while actively changing code.

## Doc 1: Junior Onboarding Checklist

- Install dependencies and use scripts from `package.json` (`package.json:5-35`).
- Create `.env` by hand (this export ships no `.env.example`) with `DATABASE_URL` and a 32+ character session secret (`src/lib/env.ts:9-19`).
- Generate Prisma client, migrate, seed, and start dev server (`package.json:12-14`, `package.json:6`).
- First PR checklist: identify route, hook, service, repository, schema, and test impact before coding (`src/hooks/useApiKeys.ts:25-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:1-143`, `tests/validation-boundary.test.ts:5-20`).

## Doc 2: Architecture Guide For New Engineers

Navigate from user action to persistence: page -> component -> hook -> `fetchJson` -> route -> wrapper -> schema -> service -> permission -> repository -> Prisma model (`src/app/orgs/[orgId]/keys/page.tsx:11-15`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/lib/http/client.ts:9-27`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/lib/auth/withAuth.ts:19-30`, `src/lib/validation/apiKeySchemas.ts:22-52`, `src/services/apiKeyService.ts:70-329`, `src/lib/auth/permissions.ts:27-68`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:81-143`).

## Doc 3: Code Review Checklist

- Confirm public input is validated (`src/lib/validation/apiKeySchemas.ts:22-52`).
- Confirm protected API routes use auth wrappers (`src/lib/auth/withAuth.ts:19-30`).
- Confirm service permission checks match role intent (`src/lib/auth/permissions.ts:20-68`).
- Confirm repository queries bind `organizationId` (`src/repositories/apiKeyRepository.ts:49-82`).
- Confirm sensitive mutations write audit logs inside transactions (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:241-313`).
- Confirm mutation hooks invalidate affected caches (`src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-67`).
- Confirm tests match the risk (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`).

## Doc 4: Debugging Playbook

- 401/403: inspect signed cookie resolution, membership lookup, and permission map (`src/lib/auth/session.ts:55-77`, `src/repositories/organizationRepository.ts:22-36`, `src/lib/auth/permissions.ts:20-68`).
- 400 validation: inspect Zod schema and route parsing (`src/lib/validation/apiKeySchemas.ts:22-52`, `src/app/api/orgs/[orgId]/api-keys/route.ts:16-29`).
- Stale UI: inspect React Query invalidation (`src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-67`).
- Missing audit log: inspect service transaction and audit repository (`src/services/apiKeyService.ts:118-149`, `src/repositories/auditLogRepository.ts:22-48`).
- Cross-org leak: inspect repository `where` clauses (`src/repositories/apiKeyRepository.ts:49-82`, `src/repositories/auditLogRepository.ts:29-46`).

## Doc 5: Change Playbook

1. Create a branch.
2. Identify if schema changes are needed (`prisma/schema.prisma:1-143`).
3. Update Zod schema for new input (`src/lib/validation/apiKeySchemas.ts:22-52`).
4. Update service logic and permission checks (`src/services/apiKeyService.ts:70-329`, `src/lib/auth/permissions.ts:20-68`).
5. Update repository query with tenant binding (`src/repositories/apiKeyRepository.ts:48-192`).
6. Update hooks and invalidation (`src/hooks/useApiKeys.ts:25-59`, `src/hooks/useApiKeyDetails.ts:31-70`).
7. Update components (`src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/components/api-keys/KeyDetailScreen.tsx:19-181`).
8. Add or update tests (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`).

## Doc 6: Senior Ownership Notes

Monitor tenant isolation, audit completeness, auth strength, cache invalidation, and query growth (`src/repositories/apiKeyRepository.ts:49-192`, `src/services/apiKeyService.ts:118-313`, `src/lib/auth/session.ts:31-101`, `src/hooks/useApiKeyDetails.ts:47-67`, `src/repositories/auditLogRepository.ts:29-46`). Improve production auth, CSRF, pagination, test depth, and setup docs (`src/components/api-keys/LoginForm.tsx:28-63`, `src/lib/auth/session.ts:79-89`, `src/repositories/apiKeyRepository.ts:49-72`, `tests/validation-boundary.test.ts:5-20`, `src/lib/env.ts:9-13` — no `.env.example` ships in this export).

## Doc 7: Interview Walkthrough

Practice answer: "I worked with a Next.js API key management portal. It models users, organizations, memberships, API keys, rotations, and audit logs in Prisma; the frontend uses App Router pages, components, and React Query hooks; API routes validate input and delegate to services; services enforce permissions and transactions; repositories bind database access to organization ids. I would improve production auth, CSRF, pagination, and integration tests." Support every sentence with `prisma/schema.prisma:43-143`, `src/app/orgs/[orgId]/keys/page.tsx:1-16`, `src/hooks/useApiKeys.ts:1-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:1-32`, `src/services/apiKeyService.ts:1-329`, `src/repositories/apiKeyRepository.ts:1-192`, `src/components/api-keys/LoginForm.tsx:28-63`, and `tests/data-isolation.test.ts:5-27`.

**The Aha Moment:** Good workflow docs help you change the system without violating its safety rules.  
**Socratic Checkpoint:**  
1. Which doc do you use before a first PR?  
2. Which checklist catches tenant leaks?  
3. Which playbook catches stale UI?  
4. Which notes identify production risks?  
5. Which talking point best explains the architecture?  
How to self-grade: strong answers cite the checklist sections above and connect them to actual files such as `src/repositories/apiKeyRepository.ts:49-82`, `src/hooks/useApiKeyDetails.ts:47-67`, `src/components/api-keys/LoginForm.tsx:28-63`, and `src/services/apiKeyService.ts:70-329`.  
**Connects To:** Ongoing ownership, because every future feature should update these action references when system behavior changes.
