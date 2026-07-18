# Concepts Demonstrated

## Service Layer
Where to look: `src/services/apiKeyService.ts` — `createApiKey()`, `updateApiKey()`, `revokeApiKey()`, and `rotateApiKey()` own business rules, transaction boundaries, and audit decisions.
Also see: `src/services/sessionService.ts` for the same pattern applied to login.
Risk if wrong: Business rules drift into routes and UI, making security behavior inconsistent and difficult to review.

## Repository Pattern
Where to look: `src/repositories/apiKeyRepository.ts` — the repository owns tenant-scoped Prisma query shapes such as `findById()` and `rotate()`.
Also see: `src/repositories/organizationRepository.ts` for org-membership resolution and `src/repositories/auditLogRepository.ts` for append-only audit writes.
Risk if wrong: Tenant filters or query shapes get duplicated and eventually diverge.

## Zod Validation Boundary
Where to look: `src/lib/validation/apiKeySchemas.ts` — `createApiKeySchema`, `updateApiKeySchema`, and `rotateApiKeySchema` validate and normalize inputs before the service layer.
Also see: `src/lib/validation/authSchemas.ts` for the login input boundary.
Risk if wrong: Invalid data reaches services and creates broken records or unexpected exceptions.

## Auth / Session Flow
Where to look: `src/lib/auth/session.ts` — `verifySignedSessionValue()` and `resolveActorFromRequest()` define the trusted identity path.
Also see: `src/lib/auth/withAuth.ts` for how protected routes consume that logic.
Risk if wrong: Forged or stale sessions can bypass intended access control.

## Role-Based Access Control
Where to look: `src/lib/auth/permissions.ts` — `organizationRolePermissions`, `assertOrganizationPermission()`, and `assertCanManageKeyLifecycle()`.
Also see: `src/services/auditLogService.ts` and `src/services/apiKeyService.ts` for real call sites.
Risk if wrong: Routes appear protected but allow actions the product policy does not permit.

## State Transitions
Where to look: `src/services/apiKeyService.ts` — `revokeApiKey()` rejects duplicate revoke operations and `rotateApiKey()` rejects revoked keys.
Also see: `src/lib/validation/apiKeySchemas.ts` where revoke is modeled as a distinct action branch.
Risk if wrong: The system reports success for impossible or already-completed transitions and hides race conditions.

## Audit Logging
Where to look: `src/repositories/auditLogRepository.ts` — `create()` and `listByOrganization()`.
Also see: `src/services/sessionService.ts` and `src/services/apiKeyService.ts` for where audit writes are attached to domain events.
Risk if wrong: Security-sensitive actions happen without traceability, making incident review unreliable.

## Multi-Tenancy
Where to look: `src/repositories/apiKeyRepository.ts` — every query binds `organizationId`, especially `findById()`, `updateConfiguration()`, `revoke()`, and `rotate()`.
Also see: `src/repositories/organizationRepository.ts` — `findMembershipForUser()` is the proof of tenant membership.
Risk if wrong: One tenant can read or mutate another tenant's credentials or audit history.

## One-Time Secret Exposure
Where to look: `src/lib/security/apiKeys.ts` — `generateApiKeyMaterial()` returns plaintext only once and stores only `secretHash`.
Also see: `src/components/api-keys/CreateApiKeyForm.tsx` and `src/components/api-keys/KeyDetailScreen.tsx` where the UI surfaces the one-time secret immediately after create or rotate.
Risk if wrong: Plaintext secrets get stored permanently or become unrecoverable for users right after creation.

## Client Cache Invalidation
Where to look: `src/hooks/useApiKeys.ts` and `src/hooks/useApiKeyDetails.ts` — mutation `onSuccess` handlers invalidate key and audit queries.
Also see: `src/hooks/useAuditLogs.ts` for the audit read path.
Risk if wrong: The UI shows stale credential status or misses newly generated rotation history.
