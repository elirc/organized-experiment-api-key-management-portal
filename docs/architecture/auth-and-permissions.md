# Auth And Permissions

## Why Multi-Tenancy Applies

Multi-tenancy is included because API key portals are usually operated per organization, and one organization's credentials, limits, and audit history must never bleed into another organization's view. In this codebase that decision becomes concrete in `prisma/schema.prisma` through `ApiKey.organizationId`, `AuditLog.organizationId`, and `OrganizationMembership.organizationId`, and then again in `src/repositories/apiKeyRepository.ts` where every key query binds `organizationId`.

## Session Flow

- Login input is validated in `src/app/api/auth/login/route.ts` with `loginSchema.parse()` near the top of the handler.
- The login business rule lives in `src/services/sessionService.ts` in `login()`, where the code checks `userRepository.findByEmail()`, `organizationRepository.findBySlug()`, and then `organizationRepository.findMembershipForUser()` before any cookie is issued.
- The session cookie is signed in `src/lib/auth/session.ts` inside `createSignedSessionValue()` and verified in `verifySignedSessionValue()` in the upper half of the file.
- Authenticated actor hydration happens lower in `src/lib/auth/session.ts` in `resolveActorFromRequest()`, which reloads the user from the database instead of trusting role data from the cookie.
- Protected routes use `src/lib/auth/withAuth.ts` — `withAuth()` to resolve the actor before the route-specific handler runs.

## Roles

### Platform Role

- `PlatformRole.PLATFORM_ADMIN` is defined in `prisma/schema.prisma`.
- `src/lib/auth/permissions.ts` — `assertOrganizationPermission()` short-circuits for `actor.platformRole === "PLATFORM_ADMIN"`, which means platform admins bypass org membership checks for operational access.

### Organization Roles

Organization roles are defined in `prisma/schema.prisma` as `OWNER`, `ADMIN`, `AUDITOR`, and `DEVELOPER`, and the allowed actions are centralized in `src/lib/auth/permissions.ts` in the `organizationRolePermissions` map.

- `OWNER`: full key and audit access.
- `ADMIN`: full key and audit access.
- `AUDITOR`: metadata and audit-log reads only.
- `DEVELOPER`: can read, create, update, and rotate keys, but ownership-sensitive lifecycle checks apply.

## Permission Enforcement

- Coarse role permission checks happen in `src/lib/auth/permissions.ts` — `assertOrganizationPermission()`.
- Ownership-sensitive checks happen in the same file in `assertCanManageKeyLifecycle()`. That function allows `DEVELOPER` only when `apiKey.createdById === actor.userId`.
- The service layer is where the permission functions are called:
  - `src/services/apiKeyService.ts` — `listApiKeys()` and `getApiKey()` call `assertOrganizationPermission()`.
  - `src/services/apiKeyService.ts` — `updateApiKey()`, `rotateApiKey()`, and `revokeApiKey()` call `assertCanManageKeyLifecycle()`.
  - `src/services/auditLogService.ts` — `listAuditLogs()` calls `assertOrganizationPermission(actor, membership, "auditLogs:read")`.

## Tenant Isolation

Tenant isolation is not implicit. It is repeated deliberately at the repository boundary:

- `src/repositories/organizationRepository.ts` — `findMembershipForUser()` binds `organizationId` and `userId` together in the composite key lookup.
- `src/repositories/apiKeyRepository.ts` — `listByOrganization()` filters by `organizationId`.
- `src/repositories/apiKeyRepository.ts` — `findById()` filters by both `id` and `organizationId`.
- `src/repositories/apiKeyRepository.ts` — `updateConfiguration()` and `rotate()` use the `(id, organizationId)` unique selector.
- `src/repositories/apiKeyRepository.ts` — `revoke()` uses `updateMany()` with both `id` and `organizationId`.
- `src/repositories/auditLogRepository.ts` — `listByOrganization()` filters by `organizationId`.

If you wanted to remove multi-tenancy later, those repository filters and the membership lookup path would be the main seams to simplify. If you wanted to add platform-vs-org scoping to more resources later, these same files are already the correct place to extend.

## What Stronger Engineers Notice

- A junior engineer might stop reading after `withAuth()` and assume that is the full security model.
- A mid-level engineer should notice that `withAuth()` only proves identity; authorization happens later in services through `src/lib/auth/permissions.ts`.
- A senior engineer worries about stale or bypassed tenant scoping, which is why the org filter appears again in repository writes even after an earlier service-layer read already proved access.
