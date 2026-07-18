# User Story Build Path

Use these stories as real tickets for the Keyrail API key management portal. Each story is grounded in existing patterns: App Router pages render components, components call React Query hooks, hooks call API routes through `fetchJson`, routes validate with Zod and delegate to services, services enforce permission and lifecycle rules, repositories use Prisma with organization-bound queries, and tests target risky boundaries (`src/app/orgs/[orgId]/keys/page.tsx:1-16`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/lib/http/client.ts:9-27`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/lib/validation/apiKeySchemas.ts:22-52`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `tests/data-isolation.test.ts:5-27`).

Difficulty progression:

- Easy stories modify existing UI or small display behavior in 1-2 files, using existing data from `ApiKeyListItem` and components (`src/types/api.ts:31-49`, `src/components/api-keys/ApiKeyTable.tsx:11-68`).
- Medium-easy stories add UI features that read existing data through current hooks/components (`src/hooks/useAuditLogs.ts:14-19`, `src/components/api-keys/AuditLogTable.tsx:9-28`).
- Medium stories add new API behavior or state while following validation, service, and repository patterns (`src/lib/validation/apiKeySchemas.ts:22-52`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`).
- Hard stories touch frontend, backend, and database with tests around tenant and lifecycle risk (`prisma/schema.prisma:81-143`, `tests/state-transition.test.ts:20-58`).
- Expert story asks for architecture choices around caching/auth/performance because those are current improvement areas (`src/components/providers/QueryProvider.tsx:15-20`, `src/lib/auth/session.ts:31-101`, `src/repositories/apiKeyRepository.ts:49-72`).

"Done" means acceptance criteria are met, no existing safety invariant is weakened, mutation caches refresh correctly, and relevant tests pass or are added. For this repo, the invariants are tenant-bound queries, server-side permission checks, validated input, audit records for sensitive key changes, and no display of stored secret hashes (`src/repositories/apiKeyRepository.ts:49-82`, `src/lib/auth/permissions.ts:20-68`, `src/lib/validation/apiKeySchemas.ts:22-52`, `src/services/apiKeyService.ts:118-313`, `src/components/api-keys/ApiKeyTable.tsx:13-67`).

Use AI help without outsourcing your learning. Model prompt:

```text
I'm working on Story X. I'm stuck on Y. Here is what I've tried: Z. Don't give me the solution. Ask me questions that help me figure it out, and point me to the most relevant files and line ranges in this repo.
```
