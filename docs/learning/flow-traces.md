# Flow Traces

## Flow: Demo login into an organization
1. `src/components/api-keys/LoginForm.tsx` — `handleSubmit()` posts email and org slug.
2. `src/lib/http/client.ts` — `fetchJson()` sends `POST /api/auth/login`.
3. `src/app/api/auth/login/route.ts` — `POST` handler.
4. `src/lib/validation/authSchemas.ts` — `loginSchema.parse()` validates email and slug.
5. `src/services/sessionService.ts` — `login()` looks up the user, organization, and membership.
6. `src/repositories/userRepository.ts` — `findByEmail()` resolves the user.
7. `src/repositories/organizationRepository.ts` — `findBySlug()` and `findMembershipForUser()` resolve the tenant and role.
8. `src/repositories/auditLogRepository.ts` — `create()` records `LOGIN_SUCCEEDED`.
9. `src/lib/auth/session.ts` — `writeSessionCookie()` signs and sets the cookie.
10. Returns `{ data: { user, organization, membership } }`

## Flow: Create API key from the org overview
1. `src/components/api-keys/CreateApiKeyForm.tsx` — `handleSubmit()` collects name, scopes, and rate limit settings.
2. `src/hooks/useApiKeys.ts` — `useCreateApiKey()` fires `POST /api/orgs/[orgId]/api-keys`.
3. `src/app/api/orgs/[orgId]/api-keys/route.ts` — `POST` route handler.
4. `src/lib/auth/withAuth.ts` — `withAuth()` resolves the actor from the session.
5. `src/lib/validation/apiKeySchemas.ts` — `createApiKeySchema.parse()` validates the body.
6. `src/services/apiKeyService.ts` — `createApiKey()` applies RBAC, the active-key cap, secret generation, and the transaction.
7. `src/repositories/organizationRepository.ts` — `findMembershipForUser()` resolves the tenant role.
8. `src/lib/auth/permissions.ts` — `assertOrganizationPermission()` enforces `apiKeys:create`.
9. `src/repositories/apiKeyRepository.ts` — `countActiveByOrganization()` and `create()` write the key.
10. `src/repositories/auditLogRepository.ts` — `create()` records `KEY_CREATED`.
11. Returns `{ data: { apiKey, secret } }`

## Flow: Rotate a key and show the one-time secret
1. `src/components/api-keys/KeyDetailScreen.tsx` — `handleRotate()` starts the rotate mutation.
2. `src/hooks/useApiKeyDetails.ts` — `useRotateApiKey()` fires `POST /api/orgs/[orgId]/api-keys/[keyId]/rotate`.
3. `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts` — `POST` route handler.
4. `src/lib/auth/withAuth.ts` — `withAuth()` resolves identity.
5. `src/lib/validation/apiKeySchemas.ts` — `rotateApiKeySchema.parse()` validates the rotate reason.
6. `src/services/apiKeyService.ts` — `rotateApiKey()` loads the key, checks permissions, rejects revoked keys, and opens a transaction.
7. `src/repositories/apiKeyRepository.ts` — `findById()` loads the current key with tenant scoping.
8. `src/lib/auth/permissions.ts` — `assertCanManageKeyLifecycle()` enforces org role plus ownership-sensitive developer rules.
9. `src/repositories/apiKeyRepository.ts` — `rotate()` swaps the hash and creates a nested rotation row.
10. `src/repositories/auditLogRepository.ts` — `create()` records `KEY_ROTATED`.
11. Returns `{ data: { apiKey, secret } }`

## Flow: Reject auditor mutation attempt
1. `src/components/api-keys/CreateApiKeyForm.tsx` — a user submits the create form.
2. `src/hooks/useApiKeys.ts` — `useCreateApiKey()` posts to the create endpoint.
3. `src/app/api/orgs/[orgId]/api-keys/route.ts` — `POST` route handler.
4. `src/lib/auth/withAuth.ts` — `withAuth()` resolves the actor.
5. `src/services/apiKeyService.ts` — `createApiKey()` loads the membership for the tenant.
6. `src/repositories/organizationRepository.ts` — `findMembershipForUser()` returns the actor's org role.
7. `src/lib/auth/permissions.ts` — `assertOrganizationPermission()` throws when the role lacks `apiKeys:create`.
8. `src/lib/http/route-handler.ts` — `withRouteHandling()` catches the domain error.
9. `src/lib/http/responses.ts` — `toErrorResponse()` maps it to HTTP 403.
10. Returns `{ error: { code: "FORBIDDEN", ... } }`

## Flow: Reject invalid revoke transition
1. `src/components/api-keys/KeyDetailScreen.tsx` — `handleRevoke()` calls the revoke mutation.
2. `src/hooks/useApiKeyDetails.ts` — `useUpdateApiKey()` fires `PATCH /api/orgs/[orgId]/api-keys/[keyId]` with `action: "revoke"`.
3. `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts` — `PATCH` route handler picks the revoke branch.
4. `src/lib/validation/apiKeySchemas.ts` — `updateApiKeySchema.parse()` validates the revoke reason.
5. `src/services/apiKeyService.ts` — `revokeApiKey()` loads the current key and checks `status`.
6. `src/repositories/apiKeyRepository.ts` — `findById()` returns a key whose `status` is already `REVOKED`.
7. `src/services/apiKeyService.ts` — `revokeApiKey()` throws `ConflictError`.
8. `src/lib/http/route-handler.ts` — `withRouteHandling()` catches the error.
9. `src/lib/http/responses.ts` — `toErrorResponse()` returns HTTP 409.
10. Returns `{ error: { code: "CONFLICT", ... } }`
