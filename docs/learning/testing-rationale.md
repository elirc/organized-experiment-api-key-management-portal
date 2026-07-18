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
