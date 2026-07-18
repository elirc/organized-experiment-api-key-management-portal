# Build Journal

## Stage 1 — Project framing
- Built: the project definition as an org-scoped API key portal with scopes, rate limits, rotation, and audit logs.
- Decision: multi-tenancy is included because the product domain is inherently organization-scoped.
- Why: it creates a realistic backend learning surface around authorization and isolation instead of a flatter single-user CRUD app.

## Stage 2 — Stack decision
- Built: the stack contract in `package.json`, `tsconfig.json`, `tailwind.config.ts`, and `vitest.config.ts`.
- Decision: Next.js + React + TypeScript + PostgreSQL + Prisma + Zod + React Query + REST.
- Why: the product is a corporate CRUD/security portal, so the default stack is a fit and Prisma keeps the relationship-heavy schema easier to read than lower-level query builders in this teaching context.

## Stage 3 — Domain and schema
- Built: `prisma/schema.prisma` and `prisma/seed.ts`.
- Decision: represent scopes as a closed enum array on `ApiKey`, and represent rotation and audit history as separate tables.
- Why: scopes are configuration on the key record, while rotation and audit entries are temporal events that need their own actor and timestamp history.

## Stage 4 — Auth and permissions
- Built: `src/lib/auth/session.ts`, `src/lib/auth/withAuth.ts`, `src/lib/auth/permissions.ts`, and `src/services/sessionService.ts`.
- Decision: use a custom signed cookie session instead of introducing an auth framework.
- Why: the learning goal is to show the identity and permission seams clearly in local code, and the app only needs demo auth rather than a full external identity provider integration.

## Stage 5 — Service and repository boundaries
- Built: `src/services/apiKeyService.ts`, `src/services/auditLogService.ts`, `src/repositories/apiKeyRepository.ts`, `src/repositories/auditLogRepository.ts`, and `src/repositories/organizationRepository.ts`.
- Decision: every tenant-owned Prisma query must bind `organizationId`, even on writes and even after a previous access check.
- Why: the repository boundary is the last trustworthy place to enforce tenant isolation.

## Stage 6 — API edge and validation
- Built: the REST route files under `src/app/api` plus `src/lib/validation/authSchemas.ts` and `src/lib/validation/apiKeySchemas.ts`.
- Decision: keep REST rather than using tRPC.
- Why: route files such as `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts` make the request boundary explicit for learning and documentation.

## Stage 7 — UI flows
- Built: `src/components/api-keys/*`, `src/hooks/*`, `src/app/login/page.tsx`, and the org pages under `src/app/orgs`.
- Decision: keep UI components thin and push all interesting data behavior into hooks and routes.
- Why: the teaching focus is backend-oriented product engineering, so the UI is there to exercise backend seams rather than hold business logic.

## Stage 8 — Tests and docs
- Built: focused tests in `tests/*` and all architecture/learning docs in `docs/architecture` and `docs/learning`.
- Decision: keep the test suite light but load-bearing.
- Why: the required behaviors are permission rejection, validation rejection, invalid state transition rejection, and tenant-scoped query discipline.

## Major Decisions

### Decision: Prisma vs Drizzle
- Why this matters: the schema and repository layer are the main learning surface for this app.
- Options:
  - Prisma: cleaner schema DSL, strong nested relation ergonomics, easy-to-read transactions, but generated client adds tooling overhead.
  - Drizzle: closer-to-SQL query control, lighter runtime feel, but more query boilerplate for a relationship-heavy teaching project.
  - Raw SQL: maximum control, but too low-level for the learning goals here.
- Choice: Prisma.
- Why this choice won: `prisma/schema.prisma` plus `src/repositories/apiKeyRepository.ts` make the domain and tenant boundaries easier to read quickly.
- What junior/mid/senior engineers notice:
  - Junior: Prisma feels friendlier and easier to scaffold.
  - Mid: the generated client makes service-to-repository code easier to review.
  - Senior: Prisma is the right trade when clarity and transactional domain logic matter more than ultra-fine SQL control.

### Decision: Multi-tenant org model vs single-tenant app
- Why this matters: it changes the auth model, the schema, and every query shape.
- Options:
  - Single-tenant app: simpler to build, but less realistic for API key admin products.
  - Optional org scoping later: postpones complexity, but usually forces a large retrofit.
  - First-class org scoping now: more up-front work, but makes isolation reviewable from day one.
- Choice: first-class org scoping now.
- Why this choice won: API key portals are naturally tenant-aware, and the teaching value is much higher when `organizationId` is real rather than hypothetical.
- What junior/mid/senior engineers notice:
  - Junior: more fields and filters.
  - Mid: repository boundaries get sharper.
  - Senior: retrofitting tenancy later is usually more expensive and riskier than designing for it early.

### Decision: Custom signed cookie session vs auth library
- Why this matters: auth is foundational, but this project is for learning and should stay inspectable.
- Options:
  - Custom signed cookie: fully inspectable and minimal, but not a full production identity platform.
  - NextAuth/Auth.js-style integration: faster for real providers, but hides some of the teaching seams behind framework abstractions.
  - External SSO only: realistic for enterprise, but too much setup and too little code-owned learning here.
- Choice: custom signed cookie.
- Why this choice won: `src/lib/auth/session.ts` is small enough to read end-to-end, which makes identity flow teachable.
- What junior/mid/senior engineers notice:
  - Junior: easier to understand.
  - Mid: enough to reason about signed sessions and actor hydration.
  - Senior: acceptable for a learning/demo app, but a real enterprise product would likely integrate SSO and managed session revocation later.

### Decision: REST routes vs tRPC
- Why this matters: it changes how obvious the API boundary is.
- Options:
  - REST routes: explicit request edges, easy flow tracing, but more route files.
  - tRPC: great type sharing, but the transport boundary is less visible to learners.
  - GraphQL: flexible reads, but unnecessary complexity for this CRUD-heavy domain.
- Choice: REST routes.
- Why this choice won: the docs can point to concrete files like `src/app/api/orgs/[orgId]/api-keys/route.ts` and trace requests in a way that maps well to typical backend teams.
- What junior/mid/senior engineers notice:
  - Junior: the flow is easier to follow.
  - Mid: route-level validation and error handling are more explicit.
  - Senior: the explicit transport boundary is helpful when teaching service ownership and auth placement.

## PR Slices

### Slice 1 — Define the domain and stack contract
- Purpose in one sentence: establish the runtime, schema, and seeded demo data so the rest of the app has stable types and relationships.
- Files with novel logic:
  - `prisma/schema.prisma`
  - `prisma/seed.ts`
  - `src/lib/security/apiKeys.ts`
- Reviewer focus:
  - `prisma/schema.prisma`: verify `ApiKey` and `AuditLog` both carry `organizationId`, especially around the `ApiKey` model definition and its composite uniqueness.
  - `prisma/seed.ts`: verify the seed never stores plaintext secrets and that the demo memberships match the intended role matrix.
  - `src/lib/security/apiKeys.ts`: verify only hashed secrets persist and the plaintext is returned once.
- Stronger reviewer flag: a junior reviewer might accept `id`-only access patterns because ids are unique; a stronger reviewer asks why tenant binding is still present.

### Slice 2 — Add session handling and centralized permissions
- Purpose in one sentence: make identity, session verification, and RBAC explicit before any domain routes are built.
- Files with novel logic:
  - `src/lib/auth/session.ts`
  - `src/lib/auth/permissions.ts`
  - `src/services/sessionService.ts`
  - `src/lib/auth/withAuth.ts`
- Reviewer focus:
  - `src/lib/auth/session.ts`: verify the signature check and actor reload happen before protected handlers run.
  - `src/lib/auth/permissions.ts`: verify `DEVELOPER` ownership rules and the platform-admin override.
  - `src/services/sessionService.ts`: verify org membership is checked before the cookie is issued.
- Stronger reviewer flag: a junior reviewer might approve role data living in the cookie; a stronger reviewer insists on rehydrating the actor server-side.

### Slice 3 — Build the key lifecycle and audit services
- Purpose in one sentence: implement the core business logic for create, update, revoke, rotate, and audit reads.
- Files with novel logic:
  - `src/services/apiKeyService.ts`
  - `src/services/auditLogService.ts`
  - `src/repositories/apiKeyRepository.ts`
  - `src/repositories/auditLogRepository.ts`
  - `src/repositories/organizationRepository.ts`
- Reviewer focus:
  - `src/services/apiKeyService.ts`: verify transactions wrap both domain writes and audit entries, especially in `createApiKey()`, `revokeApiKey()`, and `rotateApiKey()`.
  - `src/repositories/apiKeyRepository.ts`: verify every read and write binds `organizationId`.
  - `src/services/auditLogService.ts`: verify audit access is separately permissioned, not piggybacked on generic key read access.
- Stronger reviewer flag: a junior reviewer might accept an audit write outside the transaction; a stronger reviewer treats that as an integrity bug.

### Slice 4 — Add REST route boundaries and validation
- Purpose in one sentence: expose the service layer through thin route handlers with explicit validation and consistent error mapping.
- Files with novel logic:
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/me/route.ts`
  - `src/app/api/orgs/[orgId]/api-keys/route.ts`
  - `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts`
  - `src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts`
  - `src/app/api/orgs/[orgId]/audit-logs/route.ts`
  - `src/lib/validation/apiKeySchemas.ts`
- Reviewer focus:
  - `src/app/api/orgs/[orgId]/api-keys/route.ts`: verify both GET query validation and POST body validation happen before service calls.
  - `src/app/api/orgs/[orgId]/api-keys/[keyId]/route.ts`: verify revoke is routed as its own action branch.
  - `src/lib/validation/apiKeySchemas.ts`: verify the date normalization and revoke union branch.
- Stronger reviewer flag: a junior reviewer might approve a generic PATCH payload for revoke; a stronger reviewer wants an explicit transition shape.

### Slice 5 — Add UI traces, tests, and learning docs
- Purpose in one sentence: provide a usable interface and leave behind code-reading traces that explain the architecture.
- Files with novel logic:
  - `src/hooks/useApiKeys.ts`
  - `src/hooks/useApiKeyDetails.ts`
  - `src/components/api-keys/CreateApiKeyForm.tsx`
  - `src/components/api-keys/KeyDetailScreen.tsx`
  - `tests/auth-permissions.test.ts`
  - `tests/state-transition.test.ts`
  - `docs/architecture/request-lifecycle.md`
  - `docs/learning/flow-traces.md`
- Reviewer focus:
  - `src/hooks/useApiKeyDetails.ts`: verify the invalidation paths after rotate/update so UI state stays accurate.
  - `src/components/api-keys/KeyDetailScreen.tsx`: verify the component only orchestrates interactions and does not invent authorization rules locally.
  - `tests/auth-permissions.test.ts`: verify the route returns 403 when the service raises an authorization failure.
- Stronger reviewer flag: a junior reviewer might treat cache invalidation as “UX only”; a stronger reviewer sees stale security state as a correctness bug.
