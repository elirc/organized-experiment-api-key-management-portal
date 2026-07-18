# Tier 3: Senior Missions

### Mission 18: Reverse-Engineer the Architecture Decisions
**Tier:** Senior  
**Time Estimate:** 60 minutes  
**Goal:** Infer why the app uses routes, services, repositories, hooks, and schema boundaries.  
**The Concept:** Senior reading is archaeology: you infer the building's safety priorities by where the reinforced doors are.  
**Design Intent Before You Read the Code:** Security-sensitive boundaries are separated: auth/session helpers, permission helpers, service transactions, repository tenant binding, and validation schemas (`src/lib/auth/session.ts:31-101`, `src/lib/auth/permissions.ts:20-68`, `src/services/apiKeyService.ts:118-313`, `src/repositories/apiKeyRepository.ts:49-192`, `src/lib/validation/apiKeySchemas.ts:22-52`).  
**Find It In The Code:** Open those ranges.

```ts
where: { id: keyId, organizationId } // Tenant boundary repeated at persistence layer. src/repositories/apiKeyRepository.ts:79-82
await prisma.$transaction(async (tx) => { /* key mutation + audit log */ }); // Security event and evidence commit together. src/services/apiKeyService.ts:118-149
```

**The Aha Moment:** The architecture is organized around tenant isolation and auditability.  
**Socratic Checkpoint:**  
1. What invariant is repeated most often?  
2. Which files show auditability as a design priority?  
3. Why are routes thin?  
4. Why are repositories transaction-compatible?  
5. What decision would you challenge first?  
How to self-grade: strong answers cite tenant-bound repository clauses (`src/repositories/apiKeyRepository.ts:49-82`), transaction audit writes (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:241-313`), thin routes (`src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`), `DatabaseClient` (`src/lib/db/types.ts:1-3`), and production auth/CSRF gaps (`src/components/api-keys/LoginForm.tsx:28-63`, `src/lib/auth/session.ts:79-89`).  
**Connects To:** Mission 19, because decisions imply failure modes; Mission 22, because security choices need audit.

### Mission 19: Find the Bugs Before They Happen
**Tier:** Senior  
**Time Estimate:** 55 minutes  
**Goal:** Predict likely regressions from existing patterns.  
**The Concept:** A senior engineer checks which locks someone might accidentally leave open.  
**Design Intent Before You Read the Code:** Look at repeated guardrails: validation, permission, tenant-bound queries, transactions, and cache invalidation (`src/lib/validation/apiKeySchemas.ts:22-52`, `src/lib/auth/permissions.ts:20-68`, `src/repositories/apiKeyRepository.ts:49-192`, `src/services/apiKeyService.ts:118-313`, `src/hooks/useApiKeyDetails.ts:47-67`).  
**Find It In The Code:** Open the guardrail ranges.

```ts
if (existingKey.status === "REVOKED") {
  throw new ConflictError("Revoked API keys cannot be rotated."); // State transition guard. src/services/apiKeyService.ts:278-280
}
```

**The Aha Moment:** Bugs cluster where invariants are repeated manually.  
**Socratic Checkpoint:**  
1. What happens if a repo query loses `organizationId`?  
2. What happens if a mutation omits audit logging?  
3. What happens if a hook omits invalidation?  
4. What happens if a route skips Zod?  
5. What happens if revoke is treated as delete?  
How to self-grade: strong answers cite `src/repositories/apiKeyRepository.ts:75-82`, `src/services/apiKeyService.ts:134-146`, `src/hooks/useApiKeys.ts:54-57`, `src/lib/http/responses.ts:34-44`, and `src/services/apiKeyService.ts:227-265`.  
**Connects To:** Mission 20, because predicted bugs become injection drills; Mission 23, because predictions guide tests.

### Mission 20: The Bug Injection Challenge
**Tier:** Senior  
**Time Estimate:** 60 minutes  
**Goal:** Practice debugging from user-visible symptoms without editing production code.  
**The Concept:** You are rehearsing incident response for the key cabinet. The symptom is the smoke; the code path is the wiring.  
**Design Intent Before You Read the Code:** Use existing tests and guards as your map (`tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`, `src/lib/auth/permissions.ts:45-68`, `src/services/apiKeyService.ts:227-280`).  
**Find It In The Code:** Investigate these symptoms:

```ts
await expect(apiKeyService.revokeApiKey(/* already revoked key */)).rejects.toBeInstanceOf(ConflictError); // Existing transition expectation. tests/state-transition.test.ts:43-56
```

**The Aha Moment:** Good symptoms point to exact layers.  
**Socratic Checkpoint:**  
1. Symptom: key list shows another org's key. Where do you inspect first?  
2. Symptom: invalid payload returns 500. Where do you inspect first?  
3. Symptom: rotate succeeds but audit log is missing. Where do you inspect first?  
4. Symptom: developer rotates someone else's key. Where do you inspect first?  
5. Symptom: table does not update after revoke. Where do you inspect first?  
How to self-grade: strong answers cite repository org filters (`src/repositories/apiKeyRepository.ts:49-82`), error translation (`src/lib/http/responses.ts:34-58`), transaction audit writes (`src/services/apiKeyService.ts:284-313`), permission ownership (`src/lib/auth/permissions.ts:61-68`), and invalidation (`src/hooks/useApiKeyDetails.ts:47-50`).  
**Connects To:** Mission 21, because performance bugs need symptoms too; Mission 23, because each bug deserves a targeted test.

### Mission 21: Performance X-Ray
**Tier:** Senior  
**Time Estimate:** 50 minutes  
**Goal:** Identify performance ceilings and propose bounded fixes.  
**The Concept:** A vault ledger can be accurate and still too slow if every request photocopies the whole cabinet.  
**Design Intent Before You Read the Code:** Check query sizes, indexes, client filtering, cache defaults, and render loops (`src/repositories/apiKeyRepository.ts:49-72`, `src/repositories/auditLogRepository.ts:29-46`, `prisma/schema.prisma:106-107`, `prisma/schema.prisma:141-142`, `src/components/providers/QueryProvider.tsx:15-20`, `src/components/api-keys/KeyDetailScreen.tsx:178`).  
**Find It In The Code:** Open those ranges.

```ts
return db.auditLog.findMany({
  where: { organizationId }, // Org filter, but no key target filter here. src/repositories/auditLogRepository.ts:29-33
  orderBy: { occurredAt: "desc" }, // Uses audit log ordering. src/repositories/auditLogRepository.ts:42-44
  take: 100 // Bounded audit result. src/repositories/auditLogRepository.ts:45
});
```

**The Aha Moment:** The best first performance wins are pagination and moving filters into the database.  
**Socratic Checkpoint:**  
1. Which list lacks pagination?  
2. Which list has a hard cap?  
3. Which filter is currently client-side?  
4. Which indexes support common queries?  
5. What would you measure before optimizing?  
How to self-grade: strong answers cite `src/repositories/apiKeyRepository.ts:49-72`, `src/repositories/auditLogRepository.ts:29-46`, `src/components/api-keys/KeyDetailScreen.tsx:178`, `prisma/schema.prisma:106-107`, `prisma/schema.prisma:141-142`, and propose measuring response size/query count/render time.  
**Connects To:** Mission 22, because performance and security both review boundaries; Mission 24, because history often explains scale decisions.

### Mission 22: The Security Audit
**Tier:** Senior  
**Time Estimate:** 70 minutes  
**Goal:** Audit auth, permission, tenant isolation, secret handling, and CSRF posture.  
**The Concept:** Security review asks whether the right person can do the right key operation in the right organization, with evidence left behind.  
**Design Intent Before You Read the Code:** Review demo login, signed sessions, permission guards, tenant-bound repositories, secret generation, and mutations (`src/components/api-keys/LoginForm.tsx:28-63`, `src/lib/auth/session.ts:31-101`, `src/lib/auth/permissions.ts:20-68`, `src/repositories/apiKeyRepository.ts:49-192`, `src/lib/security/apiKeys.ts:18-33`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`).  
**Find It In The Code:** Open those ranges.

```ts
response.cookies.set({
  name: SESSION_COOKIE_NAME,
  httpOnly: true, // Browser JS cannot read it. src/lib/auth/session.ts:83
  sameSite: "lax", // Some CSRF mitigation, not a full token strategy. src/lib/auth/session.ts:84
  secure: process.env.NODE_ENV === "production" // HTTPS-only in prod. src/lib/auth/session.ts:85
});
```

**The Aha Moment:** This repo has strong internal authorization patterns but demo-grade external authentication.  
**Socratic Checkpoint:**  
1. What proves cookie integrity?  
2. What proves org membership?  
3. What protects tenant data at query time?  
4. What is missing for production login?  
5. What CSRF concern remains?  
How to self-grade: strong answers cite HMAC verification (`src/lib/auth/session.ts:19-53`), membership lookup (`src/services/sessionService.ts:48-52`), org-bound queries (`src/repositories/apiKeyRepository.ts:49-82`), demo login UI (`src/components/api-keys/LoginForm.tsx:28-63`), and cookie-auth mutating routes (`src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`).  
**Connects To:** Mission 23, because security claims need tests; Mission 18, because architecture choices shape security.

### Mission 23: Write the Test That Doesn't Exist
**Tier:** Senior  
**Time Estimate:** 60 minutes  
**Goal:** Design a missing test for a high-risk behavior.  
**The Concept:** A test is a tamper seal on a safety rule. It should fail loudly if someone weakens the lock.  
**Design Intent Before You Read the Code:** Existing tests cover validation, tenant binding, authorization response, and revoked transition; a useful missing test is signed-session tamper rejection or create/rotate audit coupling (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`, `src/lib/auth/session.ts:31-53`, `src/services/apiKeyService.ts:118-149`).  
**Find It In The Code:** Open test files and `src/lib/auth/session.ts:31-53`.

```ts
const expectedSignature = signSessionPayload(encoded); // Signature is based on encoded payload. src/lib/auth/session.ts:44
if (expectedBuffer.length !== actualBuffer.length || !timingSafeEqual(expectedBuffer, actualBuffer)) {
  throw new AuthenticationError("Session signature is invalid."); // Tampering should fail. src/lib/auth/session.ts:48-50
}
```

**The Aha Moment:** A good missing test targets an invariant, not an implementation detail.  
**Socratic Checkpoint:**  
1. Which invariant will your test protect?  
2. Which existing test style will you imitate?  
3. Which module will you import?  
4. What should fail?  
5. What should stay unmocked if possible?  
How to self-grade: strong answers name signed-cookie integrity or audit transaction coupling, cite current test styles, import `createSignedSessionValue`/`verifySignedSessionValue` from `src/lib/auth/session.ts:31-53`, and define a tampered payload scenario.  
**Connects To:** Mission 24, because tests preserve history; Mission 19, because predicted bugs become tests.

### Mission 24: The Git History Tells a Story
**Tier:** Senior  
**Time Estimate:** 35 minutes  
**Goal:** Practice inferring evolution even when real git history is unavailable.  
**The Concept:** History explains why guardrails exist. In this workspace, `.git` is absent, so you infer from code shape.  
**Design Intent Before You Read the Code:** Inspect comments, tests, and patterns around tenant isolation, audit logging, route wrappers, validation, and cache invalidation (`src/repositories/apiKeyRepository.ts:49-82`, `src/services/apiKeyService.ts:118-149`, `src/lib/auth/withAuth.ts:19-30`, `src/lib/validation/apiKeySchemas.ts:22-52`, `src/hooks/useApiKeyDetails.ts:47-67`).  
**Find It In The Code:** Open the ranges above and write five plausible commits.

```ts
// Multi-tenant boundary: key lookups bind both `id` and `organizationId` to prevent cross-org enumeration. // This comment reveals an experienced security concern. src/repositories/apiKeyRepository.ts:77-78
```

**The Aha Moment:** Even without git metadata, architecture leaves fossils.  
**Socratic Checkpoint:**  
1. What commit likely introduced tenant binding?  
2. What commit likely introduced audit transactions?  
3. What commit likely introduced React Query invalidation?  
4. What commit likely introduced validation schemas?  
5. What commit would you want next?  
How to self-grade: strong answers cite `src/repositories/apiKeyRepository.ts:49-82`, `src/services/apiKeyService.ts:118-149`, `src/hooks/useApiKeyDetails.ts:47-67`, `src/lib/validation/apiKeySchemas.ts:22-52`, and propose next commits around production auth, CSRF, pagination, and integration tests.  
**Connects To:** Mission 25, because writing docs records architectural history.
