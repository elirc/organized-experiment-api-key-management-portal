# Testing Rationale

## `tests/auth-permissions.test.ts` — `returns 403 when a protected endpoint rejects the caller's role`

This test matters because permission failures are part of the product contract, not an implementation detail. The route in `src/app/api/orgs/[orgId]/audit-logs/route.ts` is supposed to translate an authorization failure into HTTP 403 through `src/lib/http/route-handler.ts` and `src/lib/http/responses.ts`. If that mapping regresses, clients start seeing generic 500s and the security boundary becomes ambiguous to both users and operators.

A more thorough production suite would add end-to-end coverage with real seeded memberships and would assert the response payload body, not just the status code.

## `tests/validation-boundary.test.ts` — `rejects invalid scope and rate limit payloads before they reach the service layer`

This test matters because `src/lib/validation/apiKeySchemas.ts` is the public input boundary for key creation. Bad clients, stale frontends, and manual API callers will eventually send malformed JSON. The point of the schema is to reject that input before it reaches `src/services/apiKeyService.ts`, where the code assumes shape and type correctness.

A more thorough production suite would verify the exact `error.details` payload and cover several more invalid cases such as malformed expiry dates and empty scope arrays.

## `tests/state-transition.test.ts` — `rejects revoking a key that is already revoked`

This test matters because state transitions are where “CRUD” apps stop being simple CRUD. `src/services/apiKeyService.ts` — `revokeApiKey()` is expected to reject a second revoke attempt with a `ConflictError` rather than silently report success. That distinction matters operationally because it tells callers whether they changed state or merely observed a previous change.

A more thorough production suite would also test the race path where another request revokes the key between the initial read and the `updateMany()` call.

## `tests/data-isolation.test.ts` — `binds both key id and organization id so one tenant cannot read another tenant's key`

This test matters because tenant scoping bugs often appear as tiny query-shape regressions in repository code. `src/repositories/apiKeyRepository.ts` — `findById()` must bind both `id` and `organizationId`. If that org filter disappears, the service layer can still look “correct” while the actual query leaks a different tenant's key metadata.

A more thorough production suite would run integration tests against a real database seeded with two organizations and would verify both read and write isolation across create, rotate, revoke, and audit log endpoints.

## Suite Size And What Could Actually Be Run

Counted, not estimated: the repo tracks **4 test files with exactly 1 `it(...)` each — 4 tests total** (`tests/auth-permissions.test.ts:24`, `tests/data-isolation.test.ts:6`, `tests/state-transition.test.ts:25`, `tests/validation-boundary.test.ts:6`). `npm test` runs `vitest run` (`package.json:10`), and `vitest.config.ts:4-13` only sets the node environment and the `@` → `src` alias. **These 4 tests were not run in this refinement pass:** no `node_modules` exist, and every one imports vitest plus Next, zod, or Prisma.

What *was* run: the dependency-free parts of the code were copied into a scratch folder outside the repo and exercised with `node --experimental-strip-types --test` on Node 22.16. **Result: 9 tests, 9 pass, 0 fail.** What was copied, and how:

- `src/lib/security/apiKeys.ts` — copied verbatim (it imports only `node:crypto`).
- `src/lib/auth/permissions.ts` — copied verbatim except the one import of `@/lib/http/errors`, which was pointed at a stub. The real `src/lib/http/errors.ts` cannot be loaded under strip-only mode: Node rejects it with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` ("TypeScript parameter property is not supported in strip-only mode") because of `public readonly statusCode` in the constructor (`src/lib/http/errors.ts:8-13`). The stub keeps the same class names and messages.
- `src/lib/auth/session.ts:19-53` (`signSessionPayload` through `verifySignedSessionValue`) — copied verbatim, with a stub `env` holding a 32-character secret, so `src/lib/env.ts` (zod) and the Prisma import never load.
- The expiry predicate at `src/lib/validation/apiKeySchemas.ts:14` and the tri-state expression at `src/services/apiKeyService.ts:191` — each copied as a one-line function.

## Exercise Ladder (Goal + Check)

Do these in order. Each **Check** is something you can confirm without guessing; the ones marked *ran* were executed as described above.

1. **Junior — Goal:** describe exactly what a generated key looks like. **Check (ran):** `generateApiKeyMaterial()` (`src/lib/security/apiKeys.ts:22-33`) returns a 40-character plaintext matching `/^kr_live_[A-Za-z0-9_-]{32}$/` (24 random bytes → 32 base64url chars), a 12-character `prefix`, `preview` equal to `` `${prefix}...${last4}` ``, and a 64-hex-character `secretHash` equal to `hashApiKeySecret(plaintext)`.

2. **Junior — Goal:** fill in the role matrix from `src/lib/auth/permissions.ts:20-25` without running anything, then confirm. **Check (ran):** `AUDITOR` may read audit logs but not rotate; `DEVELOPER` may not read audit logs; `null` membership throws "You are not a member of this organization."; a `PLATFORM_ADMIN` with `null` membership passes even `apiKeys:revoke`.

3. **Mid — Goal:** predict what `updateApiKey` sends to Prisma for `expiresAt` when the field is omitted, `null`, or a date string. **Check (ran):** the expression at `src/services/apiKeyService.ts:191` yields `undefined` (Prisma leaves the column alone), `null` (clears expiry), and a `Date` respectively.

4. **Mid — Goal:** prove the session signature actually protects identity. **Check (ran):** a round-tripped value decodes back to the original payload; swapping in a re-encoded payload for a different `userId` while keeping the old signature throws "Session signature is invalid."; a value with no dot throws "Session cookie format is invalid." (`src/lib/auth/session.ts:37-53`).

5. **Mid — Goal:** explain why a developer can rotate but not revoke their own key. **Check (ran):** with a `DEVELOPER` membership and `createdById === actor.userId`, `assertCanManageKeyLifecycle(..., "apiKeys:rotate")` passes and `"apiKeys:revoke"` throws "Your organization role does not allow this action." — the role gate at `src/lib/auth/permissions.ts:51` runs before the ownership branch at `61-63`.

6. **Senior — Goal:** decide whether the session cookie has a server-side lifetime. **Check (ran):** a value signed with `issuedAt: 0` still verifies, and so does `${value}.anything`. Conclusion: the 12-hour lifetime exists only in the browser cookie `maxAge` (`src/lib/auth/session.ts:87`). See finding 9 in `docs/codebase-improvements-and-major-issues.md`.

7. **Senior — Goal:** decide whether the expiry field is validated as a sensible future date. **Check (ran):** the predicate accepts `"2001-01-01T00:00:00Z"` (already past) and `"1"` (V8 parses it as 2001-01-01 local time); it rejects `"not a date"`. Then **Check (read):** `grep -rn expiresAt src` finds no comparison against the current time anywhere.

8. **Senior — Goal:** estimate how distinctive the displayed prefix is. **Check (ran):** 20,000 generated prefixes contained 19 duplicates in this run (the number varies per run; the birthday bound for 64^4 values predicts roughly a dozen). Decide what that means for using the prefix as a lookup key.

9. **Senior — Goal:** write the missing concurrency test for rotate-vs-revoke. **Check (not run: needs deps and a PostgreSQL database):** with a real database, fire `revokeApiKey` and `rotateApiKey` for the same key concurrently and assert that the key never ends up with a `KEY_ROTATED` audit row newer than its `KEY_REVOKED` row. On the current code (`src/repositories/apiKeyRepository.ts:161-170` has no status filter) this test is expected to fail intermittently.
