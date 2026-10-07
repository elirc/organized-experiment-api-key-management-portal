# Architectural Cartographer

This suite is a top-down onboarding guide for the Keyrail API key management portal. It is grounded in the inspected codebase: the project is a Next.js app with App Router pages, React Query client data hooks, Next API route handlers, Zod validation, service-layer business rules, repository-layer Prisma access, and a PostgreSQL Prisma schema (`package.json:6-23`, `src/app/layout.tsx:1-21`, `src/hooks/useApiKeys.ts:1-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:1-32`, `src/lib/validation/apiKeySchemas.ts:1-52`, `src/services/apiKeyService.ts:1-329`, `src/repositories/apiKeyRepository.ts:1-192`, `prisma/schema.prisma:5-143`).

Read in this order:

1. `00-reading-map.md` to build the first mental map.
2. `01-junior-engineer.md` to learn setup, folders, entry points, components, routes, and vocabulary.
3. `02-mid-level-engineer.md` to trace data and contracts end-to-end.
4. `03-senior-engineer.md` to review risk, testing, security, performance, and ownership.
5. `04-reference-suite.md` when you are actively reviewing, debugging, or explaining the system.

## Refinement Pass: Scope, Cap, And What Was Verified

**Refined, not inflated.** The `docs/` tree was already about 21,800 words (26 Markdown files) for 54 tracked files under `src/`, `tests/`, and `prisma/`. This pass deliberately did *not* aim for a multiple of that size: more prose about the same code would be padding. Instead it verified existing claims, fixed the wrong ones, and added a small set of verified findings and runnable checks. Growth is capped at roughly 10-15%.

What was checked, and how:

- **Every `path:line` citation in `docs/`** (1,567 references) was checked mechanically: the file exists and the cited range fits inside it. One reference points at a file that does not exist — `tests/session-signature.test.ts` in `03-senior-engineer.md` — and it is now explicitly labeled a *proposed* new file.
- **`.env.example` was cited in 7 docs but is not in this export** (`git ls-files` does not list it). Those citations now point at `src/lib/env.ts:9-13`, the actual source of the variable names.
- **Code quotes that carry a trailing `// ... path:N` comment** (114 lines in fenced blocks) were compared with the cited lines after whitespace normalization. Before this pass, 92 matched verbatim and 22 did not. Four of those (three route signatures and the layout `description` in `01-junior-engineer.md`) were restored to exact text. The remaining 18 are *condensed*: JSX `className` attributes, type annotations, or line breaks are left out, or `/* ... */` placeholders are used. Their line numbers still point at the right code, but read them as abbreviations, not exact copies.
- **Test count:** 4 test files, 4 tests (counted). They were not run, because no dependencies are installed. A dependency-free scratch suite of 9 checks *was* run (9/9 pass); see `docs/learning/testing-rationale.md`.
- **Git history:** the repo has one import commit, so the "no `.git` directory" claim in `03-senior-engineer.md` was corrected.
- **New verified findings** (session `issuedAt` never enforced, non-atomic 25-key cap, status-free rotate/update writes, 404-before-403 existence oracle, display-only expiry, unusable re-seed secret, 4-random-character prefixes) are numbered 9-18 in `docs/codebase-improvements-and-major-issues.md`, with debugging scenarios.

Checkpoints are not pauses. Each checkpoint includes questions and a self-grading rubric so you can answer, compare, and keep moving. Treat the app like a secure key cabinet for organizations: UI screens are the counter, hooks are the order tickets, API routes are the intake windows, services are the policy desk, repositories are the vault runners, and Prisma is the vault ledger (`src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/hooks/useApiKeys.ts:25-59`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:48-192`, `prisma/schema.prisma:81-143`).
