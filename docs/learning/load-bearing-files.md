# Load-Bearing Files

## `src/services/apiKeyService.ts`
- What it does: Owns the API key lifecycle and the transaction boundaries for create, rotate, revoke, and config updates.
- What calls it: `src/app/api/orgs/[orgId]/api-keys/route.ts`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts`, and `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts`.
- What it calls: `src/lib/auth/permissions.ts`, `src/repositories/organizationRepository.ts`, `src/repositories/apiKeyRepository.ts`, `src/repositories/auditLogRepository.ts`, and `src/lib/security/apiKeys.ts`.
- What would break or become insecure if this file were wrong: Permission bypasses, unaudited key changes, missing rotation history, and unsafe state transitions.
- What a junior engineer would likely miswrite here: Put the permission checks in the route or UI instead of keeping this as the single business-rule owner.

## `src/repositories/apiKeyRepository.ts`
- What it does: Encodes the tenant-scoped Prisma query shapes for API keys and rotations.
- What calls it: `src/services/apiKeyService.ts`.
- What it calls: Prisma `apiKey` model methods.
- What would break or become insecure if this file were wrong: Cross-tenant metadata leaks or writes against the wrong organization's key.
- What a junior engineer would likely miswrite here: Query by `id` alone and assume globally unique ids are enough for isolation.

## `src/lib/auth/permissions.ts`
- What it does: Centralizes the role-permission map and the ownership-sensitive lifecycle rule for developers.
- What calls it: `src/services/apiKeyService.ts` and `src/services/auditLogService.ts`.
- What it calls: Nothing external; it is intentionally pure business policy.
- What would break or become insecure if this file were wrong: UI-only security, inconsistent behavior between routes, or developers managing keys they do not own.
- What a junior engineer would likely miswrite here: Duplicate the permission logic in several services until the rules drift.

## `src/lib/auth/session.ts`
- What it does: Signs and verifies the session cookie, then hydrates the actor from the database.
- What calls it: `src/lib/auth/withAuth.ts`, `src/app/api/auth/login/route.ts`, and `src/app/api/auth/logout/route.ts`.
- What it calls: `src/repositories/userRepository.ts` and Node crypto utilities.
- What would break or become insecure if this file were wrong: Forged sessions, stale role data, or routes trusting unauthenticated requests.
- What a junior engineer would likely miswrite here: Store mutable authorization data directly in the cookie and never reload the user.

## `src/services/sessionService.ts`
- What it does: Turns login into a verified org-membership flow and appends a login audit entry.
- What calls it: `src/app/api/auth/login/route.ts` and `src/app/api/me/route.ts`.
- What it calls: `src/repositories/userRepository.ts`, `src/repositories/organizationRepository.ts`, and `src/repositories/auditLogRepository.ts`.
- What would break or become insecure if this file were wrong: Users could enter organizations they do not belong to, or login would not be auditable.
- What a junior engineer would likely miswrite here: Treat login as “find user, set cookie” and forget the organization boundary entirely.

## `src/repositories/organizationRepository.ts`
- What it does: Resolves organizations and user memberships for tenant-aware permission checks.
- What calls it: `src/services/sessionService.ts`, `src/services/apiKeyService.ts`, and `src/services/auditLogService.ts`.
- What it calls: Prisma `organization` and `organizationMembership` queries.
- What would break or become insecure if this file were wrong: The service layer would make authorization decisions on incomplete or incorrect tenant context.
- What a junior engineer would likely miswrite here: Load memberships by user only and forget to bind the organization.

## `src/lib/validation/apiKeySchemas.ts`
- What it does: Defines the server-side Zod contract for list, create, update, revoke, and rotate inputs.
- What calls it: The route handlers in `src/app/api/orgs/[orgId]/api-keys`.
- What it calls: Zod parsing and transformation helpers.
- What would break or become insecure if this file were wrong: Invalid scopes, bad rate limits, or malformed expiry dates would enter the business layer.
- What a junior engineer would likely miswrite here: Validate only in the form component and leave the API edge effectively unguarded.

## `src/repositories/auditLogRepository.ts`
- What it does: Persists audit entries and serves org-scoped audit log reads.
- What calls it: `src/services/sessionService.ts`, `src/services/apiKeyService.ts`, and `src/services/auditLogService.ts`.
- What it calls: Prisma `auditLog` queries.
- What would break or become insecure if this file were wrong: Security-sensitive actions would lose traceability, or one org could inspect another org's operational history.
- What a junior engineer would likely miswrite here: Treat audit logs as “analytics-like” data and not protect them like security data.
