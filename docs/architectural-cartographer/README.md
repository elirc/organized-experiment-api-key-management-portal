# Architectural Cartographer

This suite is a top-down onboarding guide for the Keyrail API key management portal. It is grounded in the inspected codebase: the project is a Next.js app with App Router pages, React Query client data hooks, Next API route handlers, Zod validation, service-layer business rules, repository-layer Prisma access, and a PostgreSQL Prisma schema (`package.json:6-23`, `src/app/layout.tsx:1-21`, `src/hooks/useApiKeys.ts:1-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:1-32`, `src/lib/validation/apiKeySchemas.ts:1-52`, `src/services/apiKeyService.ts:1-329`, `src/repositories/apiKeyRepository.ts:1-192`, `prisma/schema.prisma:5-143`).

Read in this order:

1. `00-reading-map.md` to build the first mental map.
2. `01-junior-engineer.md` to learn setup, folders, entry points, components, routes, and vocabulary.
3. `02-mid-level-engineer.md` to trace data and contracts end-to-end.
4. `03-senior-engineer.md` to review risk, testing, security, performance, and ownership.
5. `04-reference-suite.md` when you are actively reviewing, debugging, or explaining the system.

Checkpoints are not pauses. Each checkpoint includes questions and a self-grading rubric so you can answer, compare, and keep moving. Treat the app like a secure key cabinet for organizations: UI screens are the counter, hooks are the order tickets, API routes are the intake windows, services are the policy desk, repositories are the vault runners, and Prisma is the vault ledger (`src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:81-143`).
