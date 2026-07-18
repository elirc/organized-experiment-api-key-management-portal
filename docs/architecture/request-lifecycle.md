# Request Lifecycle

Request: Create a new API key for an organization
1. `src/app/api/orgs/[orgId]/api-keys/route.ts` — `POST` parses the JSON body with `createApiKeySchema.parse()` and extracts `orgId` from the route params.
2. `src/lib/auth/withAuth.ts` — `withAuth()` resolves the signed cookie into `actor` before the route callback continues.
3. `src/lib/auth/session.ts` — `resolveActorFromRequest()` verifies the cookie signature and reloads the user from the database.
4. `src/services/apiKeyService.ts` — `createApiKey()` checks membership, enforces `apiKeys:create`, applies the active-key cap, and generates new secret material.
5. `src/repositories/organizationRepository.ts` — `findMembershipForUser()` proves the actor belongs to `orgId`.
6. `src/repositories/apiKeyRepository.ts` — `countActiveByOrganization()` and `create()` write the key inside the tenant.
7. `src/repositories/auditLogRepository.ts` — `create()` appends a `KEY_CREATED` audit entry in the same transaction.
8. Returns `201` with `{ data: { apiKey, secret } }`

Request: Rotate an existing API key
1. `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts` — `POST` validates the body with `rotateApiKeySchema.parse()`.
2. `src/lib/auth/withAuth.ts` — `withAuth()` resolves the actor.
3. `src/services/apiKeyService.ts` — `rotateApiKey()` loads the key, checks lifecycle permissions, rejects revoked keys, generates new secret material, and opens a transaction.
4. `src/repositories/apiKeyRepository.ts` — `findById()` reads the current key with `organizationId` and `keyId`.
5. `src/lib/auth/permissions.ts` — `assertCanManageKeyLifecycle()` enforces org role and key ownership rules.
6. `src/repositories/apiKeyRepository.ts` — `rotate()` updates the key with the `(id, organizationId)` selector and creates a nested `ApiKeyRotation` record.
7. `src/repositories/auditLogRepository.ts` — `create()` appends a `KEY_ROTATED` entry.
8. Returns `200` with `{ data: { apiKey, secret } }`

Request: View org audit logs
1. `src/app/api/orgs/[orgId]/audit-logs/route.ts` — `GET` reads `orgId` from params.
2. `src/lib/auth/withAuth.ts` — `withAuth()` resolves the actor from the signed cookie.
3. `src/services/auditLogService.ts` — `listAuditLogs()` loads membership and checks `auditLogs:read`.
4. `src/repositories/organizationRepository.ts` — `findMembershipForUser()` resolves the actor's role in the tenant.
5. `src/lib/auth/permissions.ts` — `assertOrganizationPermission()` checks the central role-permission map.
6. `src/repositories/auditLogRepository.ts` — `listByOrganization()` fetches the latest 100 org-scoped entries.
7. Returns `200` with `{ data: AuditLog[] }`

Request: Reject an invalid create-key payload
1. `src/app/api/orgs/[orgId]/api-keys/route.ts` — `POST` receives malformed JSON such as an invalid scope or `requestsPerWindow: 0`.
2. `src/lib/validation/apiKeySchemas.ts` — `createApiKeySchema.parse()` throws before the service layer is reached.
3. `src/lib/http/route-handler.ts` — `withRouteHandling()` catches the `ZodError`.
4. `src/lib/http/responses.ts` — `toErrorResponse()` turns the validation failure into a stable REST payload.
5. Returns `400` with `{ error: { code: "VALIDATION_ERROR", ... } }`

Request: Reject a duplicate revoke on an already-revoked key
1. `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts` — `PATCH` parses the body into the `action: "revoke"` branch of `updateApiKeySchema`.
2. `src/lib/auth/withAuth.ts` — `withAuth()` resolves the actor.
3. `src/services/apiKeyService.ts` — `revokeApiKey()` loads the key and sees `status === "REVOKED"`.
4. `src/services/apiKeyService.ts` — `revokeApiKey()` throws `new ConflictError("This API key has already been revoked.")` before any write occurs.
5. `src/lib/http/route-handler.ts` — `withRouteHandling()` catches the domain error.
6. `src/lib/http/responses.ts` — `toErrorResponse()` maps it to HTTP 409.
7. Returns `409` with `{ error: { code: "CONFLICT", ... } }`
