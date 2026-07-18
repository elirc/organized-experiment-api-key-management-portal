# Domain Model

```mermaid
erDiagram
  User ||--o{ OrganizationMembership : joins
  Organization ||--o{ OrganizationMembership : has
  Organization ||--o{ ApiKey : owns
  User ||--o{ ApiKey : creates
  ApiKey ||--o{ ApiKeyRotation : rotates
  User ||--o{ ApiKeyRotation : performs
  Organization ||--o{ AuditLog : records
  User ||--o{ AuditLog : acts
  ApiKey ||--o{ AuditLog : targets
```

## Entities

### User

- Schema/model: `prisma/schema.prisma` — `model User`
- Primary service owner: `src/services/sessionService.ts` — `login()` resolves the actor; `src/services/apiKeyService.ts` uses `actor.userId` for ownership-sensitive key operations.

### Organization

- Schema/model: `prisma/schema.prisma` — `model Organization`
- Primary service owner: `src/services/sessionService.ts` — `login()` resolves the requested org by slug; `src/services/auditLogService.ts` and `src/services/apiKeyService.ts` use the org id as the tenant boundary.

### OrganizationMembership

- Schema/model: `prisma/schema.prisma` — `model OrganizationMembership`
- Primary service owner: `src/lib/auth/permissions.ts` uses the membership role as the RBAC input after `src/repositories/organizationRepository.ts` resolves it with `findMembershipForUser()`.

### ApiKey

- Schema/model: `prisma/schema.prisma` — `model ApiKey`
- Primary service owner: `src/services/apiKeyService.ts` — `listApiKeys()`, `getApiKey()`, `createApiKey()`, `updateApiKey()`, `revokeApiKey()`, and `rotateApiKey()`.

### ApiKeyRotation

- Schema/model: `prisma/schema.prisma` — `model ApiKeyRotation`
- Primary service owner: `src/services/apiKeyService.ts` — `rotateApiKey()` writes the new secret material and nested rotation record together through `src/repositories/apiKeyRepository.ts` — `rotate()`.

### AuditLog

- Schema/model: `prisma/schema.prisma` — `model AuditLog`
- Primary service owner: `src/services/apiKeyService.ts` and `src/services/sessionService.ts` create entries through `src/repositories/auditLogRepository.ts` — `create()`. Reads are owned by `src/services/auditLogService.ts` — `listAuditLogs()`.

## Why The Model Looks Like This

- `ApiKey.scopes` is an enum array in `prisma/schema.prisma` because scope choices are closed and permission-like, not arbitrary strings.
- `ApiKeyRotation` exists as a separate model because rotation is a lifecycle event with actor, timestamp, reason, and previous key material metadata.
- `AuditLog` is separate from `ApiKeyRotation` because not every sensitive event is a rotation. Login, config updates, and revoke actions all need a common append-only trail.
- `OrganizationMembership` is the pivot point for multi-tenancy and RBAC. The rest of the system does not infer org access from the UI; it resolves membership explicitly through `src/repositories/organizationRepository.ts`.
