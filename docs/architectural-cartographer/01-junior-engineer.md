# Junior Engineer Guide

## Setup And Run

The repo exposes scripts for development, build, start, lint, test, Prisma generate/migrate, and seed (`package.json:5-15`). It expects PostgreSQL through `DATABASE_URL`, a long `SESSION_SECRET`, and `NEXT_PUBLIC_APP_NAME` (`src/lib/env.ts:9-19`). The Prisma schema uses a PostgreSQL datasource (`prisma/schema.prisma:5-8`). Note: this export contains **no** `.env.example` (it is not tracked; `.gitignore` would allow it via `!.env.example`, but the file is absent), so the env schema in `src/lib/env.ts:9-13` is the only source of truth for variable names.

Reconstructed local setup:

```bash
npm install
# create .env by hand (no .env.example is shipped) with:
#   DATABASE_URL=postgresql://...   (must parse as a URL, src/lib/env.ts:10)
#   SESSION_SECRET=<32+ chars>      (src/lib/env.ts:11)
npm run prisma:generate
npm run prisma:migrate
npm run db:seed
npm run dev
```

Seed data creates Acme and Globex organizations, demo users, memberships, and a starter API key; the seed prints the starter secret once (`prisma/seed.ts:13-96`). Caveat: the starter key is upserted with `update: {}` (`prisma/seed.ts:77-79`), so on a second `npm run db:seed` the script prints a *freshly generated* secret (`prisma/seed.ts:75`, `prisma/seed.ts:96`) that was never stored — only the secret from the very first seed run matches the stored hash. Missing setup gap: there is no root README, `.env.example`, or Docker Compose file in this export for starting PostgreSQL, so database startup must be supplied by the developer environment (`package.json:1-37`, `src/lib/env.ts:9-13`).

## Folder Orientation

- `src/app`: Next App Router pages and API routes; the root page redirects to login, login renders `LoginForm`, org pages render `AppShell` and key screens, and API route files handle auth/login/org/key endpoints (`src/app/page.tsx:1-5`, `src/app/login/page.tsx:1-11`, `src/app/orgs/[orgId]/keys/page.tsx:1-16`, `src/app/api/auth/login/route.ts:1-27`, `src/app/api/orgs/[orgId]/api-keys/route.ts:1-32`).
- `src/components`: UI components for layout and API-key screens (`src/components/layout/AppShell.tsx:1-42`, `src/components/api-keys/ApiKeyListScreen.tsx:1-55`, `src/components/api-keys/KeyDetailScreen.tsx:1-181`).
- `src/hooks`: React Query client-side data access hooks (`src/hooks/useApiKeys.ts:1-59`, `src/hooks/useApiKeyDetails.ts:1-70`, `src/hooks/useAuditLogs.ts:1-19`, `src/hooks/useSession.ts:1-19`).
- `src/lib`: shared environment, database, HTTP, auth, validation, and security helpers (`src/lib/env.ts:1-19`, `src/lib/db/prisma.ts:1-22`, `src/lib/http/client.ts:1-27`, `src/lib/auth/session.ts:1-101`, `src/lib/validation/apiKeySchemas.ts:1-52`, `src/lib/security/apiKeys.ts:1-33`).
- `src/services`: business logic for sessions, API keys, and audit logs (`src/services/sessionService.ts:1-82`, `src/services/apiKeyService.ts:1-329`, `src/services/auditLogService.ts:1-22`).
- `src/repositories`: database query objects for users, organizations, API keys, and audit logs (`src/repositories/userRepository.ts:1-22`, `src/repositories/organizationRepository.ts:1-51`, `src/repositories/apiKeyRepository.ts:1-192`, `src/repositories/auditLogRepository.ts:1-48`).
- `src/types`: shared TypeScript API and auth view types (`src/types/api.ts:1-113`, `src/types/auth.ts:1-21`).
- `prisma`: schema and seed data (`prisma/schema.prisma:1-143`, `prisma/seed.ts:1-106`).
- `tests`: Vitest tests for risky boundaries (`tests/validation-boundary.test.ts:1-20`, `tests/data-isolation.test.ts:1-27`, `tests/auth-permissions.test.ts:1-44`, `tests/state-transition.test.ts:1-58`).

One level deeper:

- Important frontend folder `src/components/api-keys`: `LoginForm` handles demo session creation, `ApiKeyListScreen` composes list/create/audit, `ApiKeyTable` renders safe metadata, `CreateApiKeyForm` creates keys and displays one-time secrets, `KeyDetailScreen` updates/rotates/revokes one key, and `AuditLogTable` renders audit entries (`src/components/api-keys/LoginForm.tsx:35-125`, `src/components/api-keys/ApiKeyListScreen.tsx:18-55`, `src/components/api-keys/ApiKeyTable.tsx:11-68`, `src/components/api-keys/CreateApiKeyForm.tsx:17-117`, `src/components/api-keys/KeyDetailScreen.tsx:19-181`, `src/components/api-keys/AuditLogTable.tsx:9-28`).
- Important frontend folder `src/hooks`: hooks keep fetch and mutation behavior out of components and centralize cache keys/invalidation (`src/hooks/useApiKeys.ts:25-59`, `src/hooks/useApiKeyDetails.ts:31-70`, `src/hooks/useAuditLogs.ts:14-19`).
- Important frontend folder `src/app/orgs`: page files adapt route params into component props for org overview/key inventory/key detail (`src/app/orgs/[orgId]/page.tsx:4-16`, `src/app/orgs/[orgId]/keys/page.tsx:4-16`, `src/app/orgs/[orgId]/keys/[keyId]/page.tsx:4-16`).
- Important backend folder `src/app/api`: route handlers are thin input/auth/service adapters (`src/app/api/auth/login/route.ts:14-27`, `src/app/api/me/route.ts:11-24`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`).
- Important backend folder `src/services`: services contain business rules and transactions (`src/services/sessionService.ts:35-82`, `src/services/apiKeyService.ts:70-329`, `src/services/auditLogService.ts:13-22`).
- Important backend folder `src/repositories`: repositories express database selection, tenant scoping, includes, and ordering (`src/repositories/apiKeyRepository.ts:48-192`, `src/repositories/auditLogRepository.ts:22-48`, `src/repositories/organizationRepository.ts:9-51`).

## Entry Point Walkthroughs

Frontend root:

```tsx
import { QueryProvider } from "@/components/providers/QueryProvider"; // Gives all client screens React Query access. src/app/layout.tsx:3
import { env } from "@/lib/env"; // Reads validated app name for metadata. src/app/layout.tsx:4

export const metadata = {
  title: `${env.NEXT_PUBLIC_APP_NAME} | API Key Portal`, // Uses env defaults/validation. src/app/layout.tsx:8-10
  description: "Production-style API key management portal with scopes, rotation, rate limits, and audit logs." // Describes scopes, rotation, rate limits, audit logs. src/app/layout.tsx:10
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider> {/* All pages below can use hooks backed by React Query. src/app/layout.tsx:13-18 */}
      </body>
    </html>
  );
}
```

Backend route:

```ts
export const GET = withAuth<{ orgId: string }>(async (request: NextRequest, { params, actor }) => { // Auth resolves actor before business logic. src/app/api/orgs/[orgId]/api-keys/route.ts:14
  const { orgId } = await params; // The org id comes from the App Router path. src/app/api/orgs/[orgId]/api-keys/route.ts:15
  const filters = listApiKeysQuerySchema.parse({ // Query params are validated, not trusted. src/app/api/orgs/[orgId]/api-keys/route.ts:16-19
    status: request.nextUrl.searchParams.get("status") ?? undefined,
    search: request.nextUrl.searchParams.get("search") ?? undefined
  });

  const apiKeys = await apiKeyService.listApiKeys(actor, orgId, filters); // Service enforces membership and permission. src/app/api/orgs/[orgId]/api-keys/route.ts:22
  return jsonOk(apiKeys); // Response shape is { data }. src/app/api/orgs/[orgId]/api-keys/route.ts:23
});
```

## TypeScript Orientation

- Component props are typed inline for small components, such as `ApiKeyListScreen({ organizationId }: { organizationId: string })` (`src/components/api-keys/ApiKeyListScreen.tsx:18-23`).
- API responses are explicit shared types like `ApiKeyListItem`, `ApiKeyDetail`, `CreatedApiKeyResponse`, and `RotateApiKeyResponse` (`src/types/api.ts:31-94`).
- Request shapes are often inferred by service-local types and Zod schemas rather than exported DTO classes (`src/services/apiKeyService.ts:18-38`, `src/lib/validation/apiKeySchemas.ts:27-52`).
- Prisma enums are reused in UI and validation, such as `ApiScope` in forms and schemas (`src/components/api-keys/CreateApiKeyForm.tsx:9-24`, `src/lib/validation/apiKeySchemas.ts:7-31`).

## React Component Anatomies

Simple: `AuditLogTable`.

```tsx
export function AuditLogTable({ logs }: { logs: AuditLogItem[] }) { // Props are the component contract. src/components/api-keys/AuditLogTable.tsx:9
  return (
    <section>
      {logs.map((log) => ( // Pure render: no fetch, no mutation, easy to test visually. src/components/api-keys/AuditLogTable.tsx:14
        <article key={log.id}>
          <p>{log.summary}</p> {/* User-readable event summary from backend. src/components/api-keys/AuditLogTable.tsx:17 */}
          <span>{log.action}</span> {/* Machine-style action label from AuditAction. src/components/api-keys/AuditLogTable.tsx:18 */}
          <p>Actor: {log.actor?.email ?? "System"} | Target: {log.targetType} {log.apiKey?.name ?? log.targetId}</p> {/* Incident context. src/components/api-keys/AuditLogTable.tsx:20-22 */}
        </article>
      ))}
    </section>
  );
}
```

Medium: `CreateApiKeyForm`.

```tsx
const createMutation = useCreateApiKey(organizationId); // Mutation knows endpoint and invalidation. src/components/api-keys/CreateApiKeyForm.tsx:18
const [latestSecret, setLatestSecret] = useState<CreatedApiKeyResponse["secret"] | null>(null); // Secret is kept only for immediate display. src/components/api-keys/CreateApiKeyForm.tsx:19

async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); // Stay in React flow. src/components/api-keys/CreateApiKeyForm.tsx:26-27
  const response = await createMutation.mutateAsync({
    name,
    description,
    scopes,
    rateLimit: { requestsPerWindow, windowSeconds }
  }); // Sends the same shape Zod expects server-side. src/components/api-keys/CreateApiKeyForm.tsx:29-34
  setLatestSecret(response.secret); // Shows one-time plaintext returned by service. src/components/api-keys/CreateApiKeyForm.tsx:36
}
```

Complex: `KeyDetailScreen`.

```tsx
const apiKeyQuery = useApiKeyDetail(organizationId, keyId); // Detail read. src/components/api-keys/KeyDetailScreen.tsx:20
const updateMutation = useUpdateApiKey(organizationId, keyId); // Update and revoke use PATCH. src/components/api-keys/KeyDetailScreen.tsx:21
const rotateMutation = useRotateApiKey(organizationId, keyId); // Rotate uses dedicated POST endpoint. src/components/api-keys/KeyDetailScreen.tsx:22

async function handleRotate() {
  const response = await rotateMutation.mutateAsync("Routine credential rotation after deployment."); // Gives backend a reason. src/components/api-keys/KeyDetailScreen.tsx:53-54
  setLatestRotatedSecret(response.secret.plaintext); // New secret is displayed once. src/components/api-keys/KeyDetailScreen.tsx:55
}

async function handleRevoke() {
  await updateMutation.mutateAsync({
    action: "revoke", // Discriminated union branch. src/components/api-keys/KeyDetailScreen.tsx:58-61
    reason: "Credential retired because the integration has been decommissioned."
  });
}
```

## Backend Route Anatomies

Login route:

```ts
export const POST = withRouteHandling(async (request: NextRequest) => { // Shared error translation. src/app/api/auth/login/route.ts:14
  const input = loginSchema.parse(await request.json()); // Validate email and org slug. src/app/api/auth/login/route.ts:15
  const session = await sessionService.login(input); // Confirms user, org, membership and writes audit log. src/app/api/auth/login/route.ts:16
  const response = NextResponse.json({ data: session }); // Matches ApiResponse shape. src/app/api/auth/login/route.ts:17
  writeSessionCookie(response, { userId: session.user.id, activeOrganizationId: session.organization.id, issuedAt: Date.now() }); // Signed HTTP-only cookie. src/app/api/auth/login/route.ts:20-24
  return response;
});
```

List/create route:

```ts
export const POST = withAuth<{ orgId: string }>(async (request: NextRequest, { params, actor }) => { // Protected route gets actor. src/app/api/orgs/[orgId]/api-keys/route.ts:26
  const { orgId } = await params; // Tenant comes from URL. src/app/api/orgs/[orgId]/api-keys/route.ts:27
  const input = createApiKeySchema.parse(await request.json()); // Server-side shape and limits. src/app/api/orgs/[orgId]/api-keys/route.ts:28
  const created = await apiKeyService.createApiKey(actor, orgId, input); // Business rules. src/app/api/orgs/[orgId]/api-keys/route.ts:29
  return jsonCreated(created); // 201 wrapper. src/app/api/orgs/[orgId]/api-keys/route.ts:31
});
```

Rotate route:

```ts
export const POST = withAuth<{ orgId: string; keyId: string }>(async (request: NextRequest, { params, actor }) => { // Requires org and key. src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:14
  const { orgId, keyId } = await params; // Both ids flow to service. src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:15
  const input = rotateApiKeySchema.parse(await request.json()); // Optional reason is still validated. src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:16
  const rotated = await apiKeyService.rotateApiKey(actor, orgId, keyId, input.reason); // Permission, status, transaction, audit. src/app/api/orgs/[orgId]/api-keys/[keyId]/rotate/route.ts:18
  return jsonOk(rotated);
});
```

## Domain Glossary

- API key: credential metadata plus hashed secret, prefix, status, scopes, rate limit, owner, timestamps, rotations, and audit logs (`prisma/schema.prisma:81-108`).
- Plaintext secret: generated one time and returned after create/rotate; database stores `secretHash`, not plaintext (`src/lib/security/apiKeys.ts:22-33`, `src/services/apiKeyService.ts:151-165`, `src/services/apiKeyService.ts:315-327`).
- Prefix: first 12 characters of the generated secret, safe enough to display for recognition (`src/lib/security/apiKeys.ts:22-31`, `src/components/api-keys/ApiKeyTable.tsx:33-37`).
- Scope: permission attached to an API key, such as `READ_EVENTS` or `MANAGE_API_KEYS` (`prisma/schema.prisma:27-33`, `src/components/api-keys/CreateApiKeyForm.tsx:15-24`).
- Rate limit: `requestsPerWindow` plus `windowSeconds` stored on the key (`prisma/schema.prisma:90-91`, `src/lib/validation/apiKeySchemas.ts:17-20`).
- Rotation: replacement of secret material while recording previous prefix/hash and actor (`prisma/schema.prisma:110-123`, `src/repositories/apiKeyRepository.ts:161-190`).
- Revocation: state transition from `ACTIVE` to `REVOKED`, guarded against repeated revoke attempts (`prisma/schema.prisma:22-25`, `src/services/apiKeyService.ts:227-265`).
- Organization: tenant boundary that owns memberships, keys, and audit logs (`prisma/schema.prisma:56-65`).
- Membership: user-to-organization role record used for access checks (`prisma/schema.prisma:67-79`, `src/repositories/organizationRepository.ts:22-36`).
- Audit log: immutable-ish event record used for security review and incident context (`prisma/schema.prisma:125-143`, `src/repositories/auditLogRepository.ts:22-48`).

## Junior Socratic Checkpoint

1. Where does the app get its project scripts and dependencies?
2. Why is `organizationId` passed through so many layers?
3. What does `QueryProvider` enable?
4. Why does create key show the secret immediately?
5. Which file decides whether a developer can rotate a key?
6. What happens when Zod validation fails?
7. Which tables would you inspect to explain one key's history?

How to self-grade: strong answers cite `package.json:5-35`, follow `organizationId` from page to hook to route to service to repository (`src/app/orgs/[orgId]/keys/page.tsx:9-14`, `src/hooks/useApiKeys.ts:25-41`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-32`, `src/services/apiKeyService.ts:70-329`, `src/repositories/apiKeyRepository.ts:49-82`), explain React Query provider/cache (`src/components/providers/QueryProvider.tsx:12-26`), name one-time secret behavior (`src/components/api-keys/CreateApiKeyForm.tsx:46-50`), name permission guard (`src/lib/auth/permissions.ts:45-68`), name error translation (`src/lib/http/responses.ts:20-58`), and connect `ApiKey`, `ApiKeyRotation`, and `AuditLog` (`prisma/schema.prisma:81-143`).
