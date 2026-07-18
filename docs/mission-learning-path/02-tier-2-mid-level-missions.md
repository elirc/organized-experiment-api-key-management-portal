# Tier 2: Mid-Level Missions

### Mission 9: State Has a Home and a Reason
**Tier:** Mid-Level  
**Time Estimate:** 35 minutes  
**Goal:** Separate local form state from server cache state.  
**The Concept:** A clipboard and a vault ledger are different. Form state is a clipboard; React Query cache is an inventory printout; Prisma is the ledger.  
**Design Intent Before You Read the Code:** `CreateApiKeyForm` owns editable fields and one-time secret display; `useApiKeys` owns server list state and invalidation (`src/components/api-keys/CreateApiKeyForm.tsx:17-37`, `src/hooks/useApiKeys.ts:25-59`).  
**Find It In The Code:** Open both files.

```tsx
const [name, setName] = useState("New integration key"); // Local draft. src/components/api-keys/CreateApiKeyForm.tsx:20
const [scopes, setScopes] = useState<string[]>([ApiScope.READ_EVENTS, ApiScope.WRITE_EVENTS]); // Local checkbox state. src/components/api-keys/CreateApiKeyForm.tsx:24
const response = await createMutation.mutateAsync({ name, description, scopes, rateLimit: { requestsPerWindow, windowSeconds } }); // Draft becomes mutation payload. src/components/api-keys/CreateApiKeyForm.tsx:29-34
```

**The Aha Moment:** State belongs closest to the truth it represents.  
**Socratic Checkpoint:**  
1. Which state is local only?  
2. Which state comes from server cache?  
3. What invalidates after create?  
4. Why is the latest secret local?  
5. What would happen if the key list were local state only?  
How to self-grade: strong answers cite `src/components/api-keys/CreateApiKeyForm.tsx:17-37`, `src/hooks/useApiKeys.ts:36-59`, and `src/types/api.ts:66-80`.  
**Connects To:** Mission 10, because hooks own server state; Mission 11, because mutations are side effects.

### Mission 10: The Custom Hook Ecosystem
**Tier:** Mid-Level  
**Time Estimate:** 40 minutes  
**Goal:** Learn how hooks standardize reads and mutations.  
**The Concept:** Hooks are reusable request slips for the key cabinet; each slip knows the endpoint, payload, and which printouts to refresh.  
**Design Intent Before You Read the Code:** `useApiKeys`, `useCreateApiKey`, `useApiKeyDetail`, `useUpdateApiKey`, `useRotateApiKey`, `useAuditLogs`, and `useSession` wrap fetches with query keys (`src/hooks/useApiKeys.ts:25-59`, `src/hooks/useApiKeyDetails.ts:31-70`, `src/hooks/useAuditLogs.ts:14-19`, `src/hooks/useSession.ts:14-19`).  
**Find It In The Code:** Open those hook files.

```ts
return useMutation({
  mutationFn: (input) => fetchJson(`/api/orgs/${organizationId}/api-keys/${keyId}`, { method: "PATCH", body: JSON.stringify(input) }), // One mutation path. src/hooks/useApiKeyDetails.ts:41-46
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ["api-key", organizationId, keyId] }); // Refresh detail. src/hooks/useApiKeyDetails.ts:47-48
    await queryClient.invalidateQueries({ queryKey: ["api-keys", organizationId] }); // Refresh list. src/hooks/useApiKeyDetails.ts:49
    await queryClient.invalidateQueries({ queryKey: ["audit-logs", organizationId] }); // Refresh audit. src/hooks/useApiKeyDetails.ts:50
  }
});
```

**The Aha Moment:** Hooks are not just convenience; they preserve consistency after writes.  
**Socratic Checkpoint:**  
1. What are the key query keys?  
2. Which mutations invalidate audit logs?  
3. Which hook reads current session?  
4. Which hook reads key detail?  
5. Why is this better than fetches inside components?  
How to self-grade: strong answers cite `src/hooks/useApiKeys.ts:36-59`, `src/hooks/useApiKeyDetails.ts:31-70`, `src/hooks/useAuditLogs.ts:14-19`, and `src/hooks/useSession.ts:14-19`.  
**Connects To:** Mission 11, because mutation side effects matter; Mission 14, because hooks bridge UI to backend.

### Mission 11: Side Effects Are Promises to the System
**Tier:** Mid-Level  
**Time Estimate:** 35 minutes  
**Goal:** Understand why create, update, revoke, and rotate must refresh dependent UI.  
**The Concept:** When a key changes in the vault, every printed report that mentions that key becomes suspect.  
**Design Intent Before You Read the Code:** Mutation hooks call endpoints and invalidate related query keys after success (`src/hooks/useApiKeys.ts:45-59`, `src/hooks/useApiKeyDetails.ts:38-70`).  
**Find It In The Code:** Open the mutation hook ranges.

```ts
onSuccess: async () => {
  await queryClient.invalidateQueries({ queryKey: ["api-key", organizationId, keyId] }); // Detail may have changed. src/hooks/useApiKeyDetails.ts:64-65
  await queryClient.invalidateQueries({ queryKey: ["api-keys", organizationId] }); // Inventory may have changed. src/hooks/useApiKeyDetails.ts:66
  await queryClient.invalidateQueries({ queryKey: ["audit-logs", organizationId] }); // Security history changed. src/hooks/useApiKeyDetails.ts:67
}
```

**The Aha Moment:** A mutation is incomplete until every affected cache knows it is stale.  
**Socratic Checkpoint:**  
1. Which caches does create invalidate?  
2. Which caches does rotate invalidate?  
3. Why does update invalidate audit logs?  
4. What stale UI would a missing invalidation cause?  
5. What test or manual check would catch it?  
How to self-grade: strong answers cite `src/hooks/useApiKeys.ts:54-57`, `src/hooks/useApiKeyDetails.ts:47-67`, and connect service audit writes at `src/services/apiKeyService.ts:134-146`, `src/services/apiKeyService.ts:195-209`, and `src/services/apiKeyService.ts:297-310`.  
**Connects To:** Mission 14, because side effects are part of the full trace; Mission 19, because stale state is a bug class.

### Mission 12: The Full API Contract
**Tier:** Mid-Level  
**Time Estimate:** 50 minutes  
**Goal:** Map endpoints, request schemas, response types, and service methods.  
**The Concept:** The API contract is the counter form: it says what the user can request, what the clerk must verify, and what receipt comes back.  
**Design Intent Before You Read the Code:** Contract spans components, hooks, routes, schemas, services, and response types (`src/components/api-keys/CreateApiKeyForm.tsx:26-37`, `src/hooks/useApiKeys.ts:45-53`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/lib/validation/apiKeySchemas.ts:27-52`, `src/services/apiKeyService.ts:105-165`, `src/types/api.ts:66-94`).  
**Find It In The Code:** Trace create and rotate contracts.

```ts
export const createApiKeySchema = z.object({ // Runtime request contract. src/lib/validation/apiKeySchemas.ts:27
  name: z.string().trim().min(3).max(80), // Business-friendly name. src/lib/validation/apiKeySchemas.ts:28
  scopes: z.array(z.nativeEnum(ApiScope)).min(1).max(8), // At least one valid enum scope. src/lib/validation/apiKeySchemas.ts:30
  rateLimit: rateLimitSchema, // Nested bounded numbers. src/lib/validation/apiKeySchemas.ts:31
  expiresAt: dateInputSchema.optional() // Optional normalized date. src/lib/validation/apiKeySchemas.ts:32
});
```

**The Aha Moment:** An API contract is not one file; it is an agreement across layers.  
**Socratic Checkpoint:**  
1. Where is create payload validated?  
2. Where is create response typed?  
3. Where does the route live?  
4. Where is the service method?  
5. Where is the database record created?  
How to self-grade: strong answers cite `src/lib/validation/apiKeySchemas.ts:27-33`, `src/types/api.ts:66-80`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/services/apiKeyService.ts:105-165`, and `src/repositories/apiKeyRepository.ts:109-118`.  
**Connects To:** Mission 14, because contracts power feature traces; Mission 17, because TypeScript contracts matter.

### Mission 13: The Middleware Chain
**Tier:** Mid-Level  
**Time Estimate:** 40 minutes  
**Goal:** Understand shared route handling and authentication wrappers.  
**The Concept:** Middleware is the security checkpoint before the vault counter. It gives every clerk the same rules.  
**Design Intent Before You Read the Code:** `withRouteHandling` catches errors; `withAuth` resolves actor; `resolveActorFromRequest` verifies signed cookie and reloads user; `toErrorResponse` maps errors to HTTP (`src/lib/http/route-handler.ts:16-24`, `src/lib/auth/withAuth.ts:19-30`, `src/lib/auth/session.ts:55-77`, `src/lib/http/responses.ts:20-58`).  
**Find It In The Code:** Open those ranges.

```ts
export function withAuth<TParams>(handler) {
  return withRouteHandling<TParams>(async (request, context) => { // Auth routes also get shared error handling. src/lib/auth/withAuth.ts:22
    const actor = await resolveActorFromRequest(request); // Signed cookie becomes actor. src/lib/auth/withAuth.ts:24
    return handler(request, { ...context, actor }); // Downstream route receives actor. src/lib/auth/withAuth.ts:25-28
  });
}
```

**The Aha Moment:** Shared wrappers prevent endpoint-by-endpoint auth drift.  
**Socratic Checkpoint:**  
1. Which wrapper catches errors?  
2. Which wrapper resolves actor?  
3. Which function verifies the cookie?  
4. Which errors map to 401/403/400?  
5. Why reload user from DB?  
How to self-grade: strong answers cite `src/lib/http/route-handler.ts:16-24`, `src/lib/auth/withAuth.ts:19-30`, `src/lib/auth/session.ts:37-77`, `src/lib/http/errors.ts:18-39`, and `src/lib/http/responses.ts:20-58`.  
**Connects To:** Mission 22, because auth wrappers are security controls; Mission 14, because every protected endpoint passes through this chain.

### Mission 14: End-to-End Feature Trace
**Tier:** Mid-Level  
**Time Estimate:** 70 minutes  
**Goal:** Trace create API key from UI through database and back.  
**The Concept:** Creating a key is like issuing a new vault badge: request, verify authority, generate credential, record ledger, record audit, hand out the secret once.  
**Design Intent Before You Read the Code:** Follow `CreateApiKeyForm` -> `useCreateApiKey` -> route -> schema -> service -> security helper -> repository -> audit repository -> Prisma schema -> UI invalidation (`src/components/api-keys/CreateApiKeyForm.tsx:26-50`, `src/hooks/useApiKeys.ts:45-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/lib/validation/apiKeySchemas.ts:27-33`, `src/services/apiKeyService.ts:105-165`, `src/lib/security/apiKeys.ts:22-33`, `src/repositories/apiKeyRepository.ts:109-118`, `src/repositories/auditLogRepository.ts:22-27`, `prisma/schema.prisma:81-143`).  
**Find It In The Code:** Open all ranges above chronologically.

```ts
const createdKey = await prisma.$transaction(async (tx) => { // Key and audit record commit together. src/services/apiKeyService.ts:118
  const apiKey = await apiKeyRepository.create(tx, { organizationId, name: input.name, prefix: material.prefix, secretHash: material.secretHash, scopes: input.scopes, createdById: actor.userId, updatedById: actor.userId }); // Credential metadata. src/services/apiKeyService.ts:120-132
  await auditLogRepository.create(tx, { organizationId, actorUserId: actor.userId, apiKeyId: apiKey.id, action: "KEY_CREATED", targetType: "api_key", targetId: apiKey.id, summary: `Created API key ${apiKey.name}.` }); // Forensics trail. src/services/apiKeyService.ts:134-146
  return apiKey;
});
```

**The Aha Moment:** The feature is correct only if the UI, API, permission, secret, database, audit, and cache steps all agree.  
**Socratic Checkpoint:**  
1. Where is one-time plaintext generated?  
2. Where is it returned?  
3. Where is the hash stored?  
4. Where is audit logging paired with creation?  
5. Where does UI refresh happen?  
How to self-grade: strong answers cite `src/lib/security/apiKeys.ts:22-33`, `src/services/apiKeyService.ts:151-165`, `prisma/schema.prisma:86-88`, `src/services/apiKeyService.ts:118-149`, and `src/hooks/useApiKeys.ts:54-57`.  
**Connects To:** Mission 19, because full traces reveal bugs; Mission 23, because high-risk traces deserve tests.

### Mission 15: Read the Diff Like an Engineer
**Tier:** Mid-Level  
**Time Estimate:** 45 minutes  
**Goal:** Review a hypothetical permission change.  
**The Concept:** A diff is a proposed change to vault policy. You review what it permits, what it forbids, and what evidence proves it.  
**Design Intent Before You Read the Code:** Current role permissions live in `permissions.ts`; lifecycle service calls those guards; tests cover some but not all permission cases (`src/lib/auth/permissions.ts:12-68`, `src/services/apiKeyService.ts:168-280`, `tests/state-transition.test.ts:20-58`).  
**Find It In The Code:** Hypothetical change: developers may revoke their own keys. Open the ranges above.

```ts
DEVELOPER: ["apiKeys:read", "apiKeys:create", "apiKeys:update", "apiKeys:rotate"] // Current developer permissions exclude revoke. src/lib/auth/permissions.ts:24
if (membership.role === "DEVELOPER" && apiKey.createdById === actor.userId) return; // Ownership guard after permission passes. src/lib/auth/permissions.ts:61-63
```

**The Aha Moment:** Permission diffs require both role-level and ownership-level tests.  
**Socratic Checkpoint:**  
1. What exact array would change?  
2. Which guard checks creator ownership?  
3. Which service path calls that guard for revoke?  
4. What tests must be added?  
5. What UI behavior might also change?  
How to self-grade: strong answers cite `src/lib/auth/permissions.ts:20-68`, `src/services/apiKeyService.ts:227-265`, and propose tests for own-key revoke, other-key denial, auditor denial, and UI affordance around `src/components/api-keys/KeyDetailScreen.tsx:97-103`.  
**Connects To:** Mission 19, because review finds bugs before runtime; Mission 22, because permissions are security.

### Mission 16: Composition Over Inheritance
**Tier:** Mid-Level  
**Time Estimate:** 35 minutes  
**Goal:** See how the screen is assembled from focused components.  
**The Concept:** Keyrail builds screens like trays in a security office: form tray, inventory tray, audit tray, lifecycle tray.  
**Design Intent Before You Read the Code:** `ApiKeyListScreen` composes `CreateApiKeyForm`, `ApiKeyTable`, and `AuditLogTable`; `AppShell` composes common page chrome around children (`src/components/api-keys/ApiKeyListScreen.tsx:14-55`, `src/components/layout/AppShell.tsx:9-42`).  
**Find It In The Code:** Open both files.

```tsx
<CreateApiKeyForm organizationId={organizationId} /> // Creation child. src/components/api-keys/ApiKeyListScreen.tsx:28
{apiKeys.data ? <ApiKeyTable organizationId={organizationId} apiKeys={apiKeys.data} /> : null} // Inventory child. src/components/api-keys/ApiKeyListScreen.tsx:48
{auditLogs.data ? <AuditLogTable logs={auditLogs.data} /> : null} // Audit child. src/components/api-keys/ApiKeyListScreen.tsx:52
```

**The Aha Moment:** Composition keeps product screens understandable without class inheritance or framework magic.  
**Socratic Checkpoint:**  
1. Which component owns page chrome?  
2. Which screen composes key management children?  
3. Which child owns create behavior?  
4. Which child is pure table rendering?  
5. What would make this composition harder to maintain?  
How to self-grade: strong answers cite `src/components/layout/AppShell.tsx:9-42`, `src/components/api-keys/ApiKeyListScreen.tsx:14-55`, `src/components/api-keys/CreateApiKeyForm.tsx:17-117`, and `src/components/api-keys/ApiKeyTable.tsx:11-68`.  
**Connects To:** Mission 18, because composition reflects architecture decisions; Mission 21, because large composed screens can affect rendering.

### Mission 17: TypeScript's Hidden Work
**Tier:** Mid-Level  
**Time Estimate:** 45 minutes  
**Goal:** Notice where TypeScript prevents mistakes before runtime.  
**The Concept:** TypeScript is the silent clerk checking that the form matches the drawer label before anyone opens the vault.  
**Design Intent Before You Read the Code:** Generic `fetchJson<T>`, response types, Prisma enum imports, and discriminated update inputs all constrain code paths (`src/lib/http/client.ts:9-27`, `src/types/api.ts:31-113`, `src/components/api-keys/CreateApiKeyForm.tsx:9-24`, `src/hooks/useApiKeyDetails.ts:14-29`).  
**Find It In The Code:** Open those files.

```ts
type UpdateApiKeyInput = { action: "update"; name?: string; scopes?: string[]; rateLimit?: { requestsPerWindow: number; windowSeconds: number } }; // Update branch. src/hooks/useApiKeyDetails.ts:14-24
type RevokeApiKeyInput = { action: "revoke"; reason: string }; // Revoke branch. src/hooks/useApiKeyDetails.ts:26-29
mutationFn: (input: UpdateApiKeyInput | RevokeApiKeyInput) => fetchJson(`/api/orgs/${organizationId}/api-keys/${keyId}`, { method: "PATCH", body: JSON.stringify(input) }) // Union constrains payload. src/hooks/useApiKeyDetails.ts:41-46
```

**The Aha Moment:** TypeScript makes illegal states harder to express, but Zod still guards real HTTP input.  
**Socratic Checkpoint:**  
1. What does `fetchJson<T>` return?  
2. Which enum powers scope checkboxes?  
3. What is the discriminant for update vs revoke?  
4. Which response type includes one-time secret preview?  
5. What can TypeScript not protect at runtime?  
How to self-grade: strong answers cite `src/lib/http/client.ts:9-27`, `src/components/api-keys/CreateApiKeyForm.tsx:9-24`, `src/hooks/useApiKeyDetails.ts:14-29`, `src/types/api.ts:66-94`, and `src/lib/validation/apiKeySchemas.ts:35-52`.  
**Connects To:** Mission 23, because tests complement types; Mission 18, because type choices are architecture choices.
