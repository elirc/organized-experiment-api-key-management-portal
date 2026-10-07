# Codebase Improvements And Major Issues

This file is intentionally separate from the three learning suites. It records senior-level critique, improvement ideas, and potential major issues found during inspection.

## What Is Strong

- The codebase has clear layering: App Router pages/components, React Query hooks, API routes, validation, services, repositories, and Prisma schema are separated (`src/app/orgs/[orgId]/keys/page.tsx:1-16`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/lib/validation/apiKeySchemas.ts:22-52`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:1-143`).
- Tenant isolation is treated as a core invariant through compound schema uniqueness and repeated repository org binding (`prisma/schema.prisma:105-107`, `src/repositories/apiKeyRepository.ts:49-82`, `src/repositories/apiKeyRepository.ts:120-190`).
- Sensitive key lifecycle mutations write audit logs in transactions, which protects operational traceability (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:182-212`, `src/services/apiKeyService.ts:241-313`).
- The app avoids storing plaintext API key secrets and only returns plaintext at creation/rotation time (`src/lib/security/apiKeys.ts:18-33`, `src/services/apiKeyService.ts:151-165`, `src/services/apiKeyService.ts:315-327`).

## Major Issues Or Risks

1. Production authentication is not implemented. The current login flow accepts seeded demo email and organization slug, checks membership, and writes a signed cookie; it does not verify a password, magic link, SSO token, or external identity provider assertion (`src/components/api-keys/LoginForm.tsx:28-63`, `src/app/api/auth/login/route.ts:14-27`, `src/services/sessionService.ts:35-76`).

2. Cookie-authenticated mutating endpoints do not show an explicit CSRF token pattern. Cookies are HTTP-only, `sameSite: "lax"`, and `secure` in production, but POST/PATCH mutation routes do not appear to verify a CSRF header/token (`src/lib/auth/session.ts:79-89`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts:20-32`, `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14-21`).

3. API key hashing uses plain SHA-256. Generated secrets are high entropy, which helps, but a production secret-verification design should consider a keyed HMAC/pepper or other threat-model-specific storage strategy (`src/lib/security/apiKeys.ts:18-33`).

4. Key list endpoint lacks pagination. The repository lists all matching keys for an organization and orders by `updatedAt`, while audit logs are capped at 100 (`src/repositories/apiKeyRepository.ts:49-72`, `src/repositories/auditLogRepository.ts:29-46`).

5. Key detail audit filtering happens client-side. `KeyDetailScreen` fetches org-level audit logs and filters by `targetId`, which is manageable with the current cap but should move into the endpoint/repository for scale and precision (`src/components/api-keys/KeyDetailScreen.tsx:23-24`, `src/components/api-keys/KeyDetailScreen.tsx:178`, `src/repositories/auditLogRepository.ts:29-46`).

6. Setup documentation is incomplete in the repo root. Scripts and a seed file exist, but this export has no root README, no `.env.example` (not tracked — checked with `git ls-files`), and no database startup definition; the env variable names can only be recovered from `src/lib/env.ts:9-13` (`package.json:5-15`, `prisma/seed.ts:1-106`).

7. Test coverage is risk-focused but narrow. Existing tests cover validation, tenant isolation, authorization response mapping, and revoked-state transition, but no component tests, database integration tests, create/rotate transaction tests, or signed-session tamper tests were found (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`, `tests/auth-permissions.test.ts:19-44`, `tests/state-transition.test.ts:20-58`, `src/lib/auth/session.ts:31-53`, `src/services/apiKeyService.ts:118-149`).

8. UI affordances are not role-aware. The server enforces permissions, but lifecycle buttons are rendered without role/ownership gating in `KeyDetailScreen`, which can create avoidable failed actions for auditors/developers (`src/components/api-keys/KeyDetailScreen.tsx:97-103`, `src/lib/auth/permissions.ts:20-68`).

## Verified Findings (Refinement Pass)

Each finding below states exactly what was read or run. "Ran" means a dependency-free copy of the code was executed with `node --experimental-strip-types --test` (Node 22.16); the full check file and its 9/9 passing results are described in `docs/learning/testing-rationale.md`. Nothing that imports zod, Prisma, Next, or vitest was run, because no `node_modules` exist in this export.

9. **Signed sessions never expire server-side.** `login/route.ts:20-24` writes `issuedAt: Date.now()` into the payload, but `verifySignedSessionValue` (`src/lib/auth/session.ts:37-53`) checks only format and HMAC and never reads `issuedAt`. The 12-hour `maxAge` (`src/lib/auth/session.ts:87`) is an instruction to the browser, not a server check, and logout only overwrites the browser cookie (`src/app/api/auth/logout/route.ts:12-16`). A copied cookie value therefore stays valid until `SESSION_SECRET` changes. Ran: a value signed with `issuedAt: 0` (1970) verified successfully. Fix shape: reject `Date.now() - payload.issuedAt > 12h` inside `verifySignedSessionValue`, and consider a server-side session/version table for real revocation.

10. **Extra cookie segments are silently ignored.** `const [encoded, signature] = cookieValue.split(".")` (`src/lib/auth/session.ts:38`) discards anything after a second dot. Ran: `${validValue}.anything` verified. Low severity (it cannot forge identity), but it is a parser that accepts more than it should; `split(".").length !== 2` would be stricter.

11. **The 25-active-key cap is check-then-act.** `countActiveByOrganization` runs at `src/services/apiKeyService.ts:110` and the insert happens later inside a separate `prisma.$transaction` at `src/services/apiKeyService.ts:118-149`. Two concurrent creates at 24 active keys can both pass the check and produce 26. Read, not run (needs a database). Moving the count inside the transaction is not enough on PostgreSQL's default READ COMMITTED isolation; a row lock on the organization or a serializable transaction is required.

12. **Rotate and update have no status predicate in their write.** The `REVOKED` guards (`src/services/apiKeyService.ts:178-180`, `278-280`) use a read taken before the transaction (`src/services/apiKeyService.ts:170`, `270`), and the repository writes use `update` on `(id, organizationId)` only (`src/repositories/apiKeyRepository.ts:120-128`, `161-170`). Contrast revoke, which puts `status: "ACTIVE"` in the `updateMany` filter (`src/repositories/apiKeyRepository.ts:146-158`) and checks `count === 0` (`src/services/apiKeyService.ts:249-251`). Consequences under concurrency (read, not run): a rotate racing a revoke can still write a new hash and a `KEY_ROTATED` audit row after `KEY_REVOKED`; two concurrent rotations both record the same `previousSecretHash` from the stale read (`src/services/apiKeyService.ts:291-292`), so the intermediate secret never appears in rotation history.

13. **Key-existence oracle on mutating routes.** In `updateApiKey`, `revokeApiKey`, and `rotateApiKey`, the key lookup and its 404 run before the permission check (`src/services/apiKeyService.ts:169-176`, `228-235`, `269-276`). A signed-in user who is not a member of `orgId` gets 404 for a key id that does not exist in that org and 403 for one that does. `getApiKey` does it in the safe order (permission at `src/services/apiKeyService.ts:98`, lookup at `100`). Low severity because ids are cuids (`prisma/schema.prisma:82`), but the inconsistency is worth fixing by checking `assertOrganizationPermission` first.

14. **Expiry and last-use are stored but never enforced.** Nothing in `src/` compares `expiresAt` to the current time, and `lastUsedAt` is only ever read (`src/services/apiKeyService.ts:58`, `89`; checked with `grep -rn lastUsedAt src`). There is no key-verification endpoint in the route tree, so these fields are display-only. The validation predicate (`src/lib/validation/apiKeySchemas.ts:14`) also accepts already-past dates and loose strings: ran `Date.parse("1")`, which V8 accepts as 2001-01-01 local time.

15. **Re-running the seed prints a secret that does not work.** The starter key is upserted with `update: {}` (`prisma/seed.ts:77-79`), but `generateApiKeyMaterial()` runs every time (`prisma/seed.ts:75`) and its plaintext is printed (`prisma/seed.ts:96`). Only the first seed run's printed secret matches the stored hash.

16. **Prefixes are not unique identifiers.** `prefix = plaintextSecret.slice(0, 12)` (`src/lib/security/apiKeys.ts:25`) is `"kr_live_"` plus only 4 random base64url characters (64^4 ≈ 16.8M values). Ran: 20,000 generated keys produced 19 duplicate prefixes. The schema does not mark `prefix` unique (`prisma/schema.prisma:86`), so nothing crashes, but the prefix shown in tables, search (`src/repositories/apiKeyRepository.ts:59`), and audit metadata (`src/services/apiKeyService.ts:305-307`) can be ambiguous across keys.

17. **`activeOrganizationId` in the session is not an authorization input.** It is written at login (`src/app/api/auth/login/route.ts:22`) and copied onto the actor (`src/lib/auth/session.ts:75`), but no service reads it; every service authorizes against the URL `orgId` via a fresh membership lookup (for example `src/services/apiKeyService.ts:72`). This is correct behavior; the trap is a future change that trusts `actor.activeOrganizationId` instead of re-checking membership.

18. **Developers can rotate their own keys but not revoke them.** `DEVELOPER` lacks `apiKeys:revoke` (`src/lib/auth/permissions.ts:24`), and `assertCanManageKeyLifecycle` calls the role check before the ownership branch (`src/lib/auth/permissions.ts:51`, `61-63`). Ran: a developer rotating their own key passes; revoking the same key throws "Your organization role does not allow this action." This is a policy choice, not a bug, but it surprises people who read only the ownership comment.

## Debugging Scenarios

- **Symptom:** a user who logged out (or whose cookie was copied off a shared machine) is still accepted. **Look at:** `src/lib/auth/session.ts:37-53`, `src/app/api/auth/logout/route.ts:12-16`. **Cause:** finding 9 — no server-side expiry or revocation.
- **Symptom:** an org shows 26 active keys although the limit message says 25. **Look at:** `src/services/apiKeyService.ts:110-118`. **Cause:** finding 11 — the count happens outside the transaction.
- **Symptom:** the audit log shows `KEY_ROTATED` after `KEY_REVOKED` for the same key, and the UI displayed a new secret for a dead key. **Look at:** `src/services/apiKeyService.ts:270-295`, `src/repositories/apiKeyRepository.ts:161-170`. **Cause:** finding 12.
- **Symptom:** the demo key secret printed by `npm run db:seed` is rejected by whatever verifies it. **Look at:** `prisma/seed.ts:75-96`. **Cause:** finding 15 — a second seed run printed a new, unstored secret.
- **Symptom:** every request fails with a Zod error before any route logic, including `/api/auth/login`. **Look at:** `src/lib/env.ts:15-19`. **Cause:** `DATABASE_URL` is missing or not a URL, or `SESSION_SECRET` is shorter than 32 characters; the env schema parses at import time.
- **Symptom:** a developer sees the key detail page but the audit section is simply missing. **Look at:** `src/components/api-keys/KeyDetailScreen.tsx:23`, `178`, `src/services/auditLogService.ts:18`. **Cause:** `DEVELOPER` lacks `auditLogs:read`, the audit query gets a 403, and the screen renders nothing when `auditLogsQuery.data` is undefined.

## Improvement Plan

1. Add production authentication: integrate passwordless, SSO, or another real identity provider before session issuance. Impact critical, effort large (`src/app/api/auth/login/route.ts:14-27`, `src/services/sessionService.ts:35-76`).

2. Add CSRF protection for mutating cookie-auth endpoints. Impact high, effort medium (`src/lib/auth/session.ts:79-89`, `src/app/api/orgs/[orgId]/api-keys/route.ts:26-32`).

3. Add pagination and query bounds for key listing. Impact high, effort medium (`src/repositories/apiKeyRepository.ts:49-72`, `src/lib/validation/apiKeySchemas.ts:22-25`).

4. Add targeted audit-log filtering by `targetId` and optionally `action`. Impact medium-high, effort medium (`src/app/api/orgs/[orgId]/audit-logs/route.ts:11-16`, `src/repositories/auditLogRepository.ts:29-46`, `src/components/api-keys/KeyDetailScreen.tsx:178`).

5. Add integration tests around key create/rotate/revoke transactions and audit records. Impact high, effort medium (`src/services/apiKeyService.ts:118-149`, `src/services/apiKeyService.ts:241-313`).

6. Add signed-session tamper test. Impact medium-high, effort small (`src/lib/auth/session.ts:31-53`).

7. Add role-aware UI using `/api/me` while keeping server checks authoritative. Impact medium, effort medium (`src/hooks/useSession.ts:14-19`, `src/app/api/me/route.ts:11-24`, `src/lib/auth/permissions.ts:20-68`, `src/components/api-keys/KeyDetailScreen.tsx:97-103`).

8. Add root setup docs or a Docker Compose file for PostgreSQL. Impact high for onboarding, effort small-medium (`package.json:12-14`, `src/lib/env.ts:9-13`, `prisma/seed.ts:1-106`).

9. Enforce `issuedAt` age in `verifySignedSessionValue` and reject cookies that do not split into exactly two segments (findings 9-10). Impact high, effort small (`src/lib/auth/session.ts:37-53`).

10. Put the status predicate into the rotate/update writes (mirror revoke's `updateMany` + count check) and take the active-key count under a lock (findings 11-12). Impact medium-high, effort medium (`src/repositories/apiKeyRepository.ts:120-170`, `src/services/apiKeyService.ts:110-149`).
