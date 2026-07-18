# Guided Reading Path

## Step 1 — `prisma/schema.prisma`
**Why read this:** It is the domain contract the rest of the app is built around.
**What to look for:** `ApiKey.organizationId`, `OrganizationMembership`, `ApiKeyRotation`, and `AuditLog`.
**What to trace:** This schema is consumed by `src/repositories/apiKeyRepository.ts`, `src/repositories/organizationRepository.ts`, and `src/repositories/auditLogRepository.ts`.
**What a junior would likely miss:** The extra `(id, organizationId)` uniqueness on `ApiKey` is there to support tenant-safe writes, not because `id` alone stopped being unique.

## Step 2 — `src/lib/auth/session.ts`
**Why read this:** It shows the identity boundary before any route-specific logic runs.
**What to look for:** `verifySignedSessionValue()` and `resolveActorFromRequest()`.
**What to trace:** Called by `src/lib/auth/withAuth.ts` and `src/app/api/auth/login/route.ts`; it calls `src/repositories/userRepository.ts`.
**What a junior would likely miss:** The cookie does not carry trusted role data; the actor is reloaded from the database on every protected request.

## Step 3 — `src/lib/auth/permissions.ts`
**Why read this:** This is the central RBAC and ownership rule table.
**What to look for:** `organizationRolePermissions`, `assertOrganizationPermission()`, and `assertCanManageKeyLifecycle()`.
**What to trace:** Called by `src/services/apiKeyService.ts` and `src/services/auditLogService.ts`; it depends on memberships loaded by `src/repositories/organizationRepository.ts`.
**What a junior would likely miss:** `DEVELOPER` can mutate only self-created keys, which is a resource-level rule layered on top of role permissions.

## Step 4 — `src/lib/validation/apiKeySchemas.ts`
**Why read this:** It is the server-side input boundary for the most important domain operations.
**What to look for:** `createApiKeySchema`, `updateApiKeySchema`, and the separate `action: "revoke"` branch.
**What to trace:** Used by `src/app/api/orgs/[orgId]/api-keys/route.ts`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts`, and `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts`.
**What a junior would likely miss:** The date normalization lives here so browser-specific form quirks do not leak into service logic.

## Step 5 — `src/services/sessionService.ts`
**Why read this:** It shows how login is treated as a business flow instead of a cookie helper.
**What to look for:** `login()` and the order of user lookup, org lookup, membership check, and audit log write.
**What to trace:** Called by `src/app/api/auth/login/route.ts`; it calls `src/repositories/userRepository.ts`, `src/repositories/organizationRepository.ts`, and `src/repositories/auditLogRepository.ts`.
**What a junior would likely miss:** The org membership check happens before the session is minted, which is the real access control decision.

## Step 6 — `src/services/apiKeyService.ts`
**Why read this:** This is the main service-layer example in the codebase.
**What to look for:** `createApiKey()`, `updateApiKey()`, `revokeApiKey()`, and `rotateApiKey()`.
**What to trace:** Called by the API key route files in `src/app/api/orgs/[orgId]/api-keys`; it calls the permission helpers and repository modules.
**What a junior would likely miss:** Transactions are used for security-sensitive writes because audit logging is part of correctness, not an optional side effect.

## Step 7 — `src/repositories/apiKeyRepository.ts`
**Why read this:** It shows what the tenant boundary looks like at the actual query layer.
**What to look for:** `findById()`, `updateConfiguration()`, `revoke()`, and `rotate()`.
**What to trace:** Called by `src/services/apiKeyService.ts`; it ultimately uses Prisma models from `prisma/schema.prisma`.
**What a junior would likely miss:** The organization filter appears again even on writes, because earlier service checks are not enough to guarantee isolation.

## Step 8 — `src/repositories/auditLogRepository.ts`
**Why read this:** It shows how audit logging is treated as a first-class data path.
**What to look for:** `create()` and `listByOrganization()`.
**What to trace:** Called by `src/services/sessionService.ts`, `src/services/apiKeyService.ts`, and `src/services/auditLogService.ts`.
**What a junior would likely miss:** Logs themselves are sensitive data, so they also need tenant scoping and permission checks.

## Step 9 — `src/app/api/orgs/[orgId]/api-keys/route.ts`
**Why read this:** It is the clearest example of a thin route file in the app.
**What to look for:** Query validation in `GET` and body validation in `POST`.
**What to trace:** Called by `src/hooks/useApiKeys.ts`; it calls `src/lib/auth/withAuth.ts`, `src/lib/validation/apiKeySchemas.ts`, and `src/services/apiKeyService.ts`.
**What a junior would likely miss:** GET query params are part of the validation boundary too.

## Step 10 — `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts`
**Why read this:** It shows a state transition living next to a standard update endpoint without becoming ambiguous.
**What to look for:** The `if (input.action === "revoke")` branch.
**What to trace:** Called by `src/hooks/useApiKeyDetails.ts`; it calls `src/services/apiKeyService.ts`.
**What a junior would likely miss:** Revoke is not “just another field update”; it is a business transition with different rules and audit consequences.

## Step 11 — `src/hooks/useApiKeyDetails.ts`
**Why read this:** It demonstrates the browser-side data boundary without business logic leakage.
**What to look for:** Query keys, endpoint paths, and invalidation after rotate/update mutations.
**What to trace:** Called by `src/components/api-keys/KeyDetailScreen.tsx`; it calls `src/lib/http/client.ts` and the API routes under `src/app/api/orgs/[orgId]/api-keys`.
**What a junior would likely miss:** Cache invalidation is part of correctness; stale security data is still a bug.

## Step 12 — `src/components/api-keys/KeyDetailScreen.tsx`
**Why read this:** It is the best UI file for seeing how the backend seams surface in the product.
**What to look for:** The update form, rotate button, and revoke button mapping to distinct mutations.
**What to trace:** This component calls `src/hooks/useApiKeyDetails.ts` and `src/hooks/useAuditLogs.ts`.
**What a junior would likely miss:** The component owns interaction state and display only; it does not decide who may rotate or revoke.
