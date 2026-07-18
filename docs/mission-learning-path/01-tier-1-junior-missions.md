# Tier 1: Junior Missions

### Mission 1: The App's Heartbeat
**Tier:** Junior  
**Time Estimate:** 25 minutes  
**Goal:** Trace how the app boots and where global client data support enters the tree.  
**The Concept:** Every app has a heartbeat: the file that wraps the rest of the UI. In Keyrail, that heartbeat is like opening the key cabinet counter before any customer requests a key operation.  
**Design Intent Before You Read the Code:** `src/app/layout.tsx` owns global HTML and providers; `QueryProvider` owns a stable React Query client; `src/app/page.tsx` redirects the root to login (`src/app/layout.tsx:1-21`, `src/components/providers/QueryProvider.tsx:1-26`, `src/app/page.tsx:1-5`).  
**Find It In The Code:** Open `src/app/layout.tsx:1-21`, `src/components/providers/QueryProvider.tsx:12-26`, and `src/app/page.tsx:1-5`.

```tsx
export default function RootLayout({ children }: { children: React.ReactNode }) { // Root wrapper for every page. src/app/layout.tsx:13
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider> // Makes React Query available below. src/app/layout.tsx:17
      </body>
    </html>
  );
}
```

```tsx
const [queryClient] = useState(() => new QueryClient({ // useState keeps one client per mounted provider. src/components/providers/QueryProvider.tsx:13-15
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: false } } // Cache defaults. src/components/providers/QueryProvider.tsx:16-20
}));
```

**The Aha Moment:** Client data fetching works across the app because the root layout wraps everything in a stable query client.  
**Socratic Checkpoint:**  
1. What file wraps every page?  
2. Why does `QueryClient` live in state?  
3. What does the root page do?  
4. Which dependency provides React Query?  
5. What would break if `QueryProvider` were removed?  
How to self-grade: strong answers cite `src/app/layout.tsx:13-18`, explain stable client identity from `src/components/providers/QueryProvider.tsx:12-26`, name root redirect from `src/app/page.tsx:1-5`, cite dependency in `package.json:17-18`, and connect hooks like `useApiKeys` to provider availability (`src/hooks/useApiKeys.ts:36-42`).  
**Connects To:** Mission 2, because folders explain where heartbeat children live; Mission 9, because state needs a stable provider.

### Mission 2: The Folder Mental Map
**Tier:** Junior  
**Time Estimate:** 35 minutes  
**Goal:** Build a map of frontend, backend, service, repository, schema, and test folders.  
**The Concept:** A codebase is a secure facility: each room has a job. The counter, intake windows, policy office, vault, and test bench should not be confused.  
**Design Intent Before You Read the Code:** Pages and API routes live under `src/app`; UI under `src/components`; data hooks under `src/hooks`; shared plumbing under `src/lib`; business rules under `src/services`; persistence under `src/repositories`; schema under `prisma`; tests under `tests` (`src/app/login/page.tsx:1-11`, `src/components/api-keys/ApiKeyListScreen.tsx:1-55`, `src/hooks/useApiKeys.ts:1-59`, `src/lib/http/client.ts:1-27`, `src/services/apiKeyService.ts:1-329`, `src/repositories/apiKeyRepository.ts:1-192`, `prisma/schema.prisma:1-143`, `tests/data-isolation.test.ts:1-27`).  
**Find It In The Code:** Open the files named above and write one sentence for each folder.

```ts
export const apiKeyService = { // Service object: business rules, not UI. src/services/apiKeyService.ts:70
  async listApiKeys(actor, organizationId, filters) { // Uses actor and tenant id. src/services/apiKeyService.ts:71
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId); // Service asks repo for access context. src/services/apiKeyService.ts:72
    assertOrganizationPermission(actor, membership, "apiKeys:read"); // Service enforces policy. src/services/apiKeyService.ts:74
  }
};
```

**The Aha Moment:** The folder names are not decoration; they encode responsibility boundaries.  
**Socratic Checkpoint:**  
1. Which folder has App Router API routes?  
2. Which folder owns Prisma queries?  
3. Which folder owns lifecycle rules?  
4. Which folder owns React Query hooks?  
5. Which folder owns persisted schema?  
How to self-grade: strong answers cite `src/app/api/orgs/[orgId]/api-keys/route.ts:1-32`, `src/repositories/apiKeyRepository.ts:48-192`, `src/services/apiKeyService.ts:70-329`, `src/hooks/useApiKeys.ts:25-59`, and `prisma/schema.prisma:1-143`.  
**Connects To:** Mission 3, because types cross folders; Mission 13, because middleware sits in shared lib.

### Mission 3: TypeScript Is a Contract
**Tier:** Junior  
**Time Estimate:** 30 minutes  
**Goal:** Read the main response and auth types as promises between frontend and backend.  
**The Concept:** TypeScript types are the labels on each key cabinet drawer. If the label lies, someone grabs the wrong credential.  
**Design Intent Before You Read the Code:** Response types are in `src/types/api.ts`; auth/session types are in `src/types/auth.ts`; Zod schemas validate runtime input (`src/types/api.ts:1-113`, `src/types/auth.ts:1-21`, `src/lib/validation/apiKeySchemas.ts:1-52`).  
**Find It In The Code:** Open `src/types/api.ts:31-113`.

```ts
export type ApiKeyListItem = { // List screen contract. src/types/api.ts:31
  id: string; // Used for links and cache identity. src/types/api.ts:32
  name: string; // Displayed in table. src/types/api.ts:33
  prefix: string; // Safe identifier, not plaintext secret. src/types/api.ts:35
  status: ApiKeyStatus; // Comes from Prisma enum. src/types/api.ts:36
  scopes: ApiScope[]; // Same domain enum used by forms. src/types/api.ts:37
  createdBy: { id: string; name: string; email: string }; // Owner display. src/types/api.ts:44-48
};
```

**The Aha Moment:** The UI knows what to render because backend responses and frontend expectations share explicit shapes.  
**Socratic Checkpoint:**  
1. Which type feeds the inventory table?  
2. Which type includes recent rotations?  
3. Which type contains one-time secret data?  
4. Which type describes the session actor?  
5. Why is Zod still needed if TypeScript exists?  
How to self-grade: strong answers cite `src/types/api.ts:31-49`, `src/types/api.ts:51-64`, `src/types/api.ts:66-94`, `src/types/auth.ts:3-15`, and explain runtime validation from `src/lib/validation/apiKeySchemas.ts:27-52`.  
**Connects To:** Mission 6, because props are typed contracts; Mission 17, because TypeScript does hidden work.

### Mission 4: Your First React Component
**Tier:** Junior  
**Time Estimate:** 30 minutes  
**Goal:** Understand a simple presentational component.  
**The Concept:** A presentational component is a display case: it should show what it receives and avoid secretly fetching from the vault.  
**Design Intent Before You Read the Code:** `AuditLogTable` receives logs and renders summary/action/actor/target; it does no fetching or mutation (`src/components/api-keys/AuditLogTable.tsx:1-28`).  
**Find It In The Code:** Open `src/components/api-keys/AuditLogTable.tsx:9-28`.

```tsx
export function AuditLogTable({ logs }: { logs: AuditLogItem[] }) { // Logs are passed in; no hidden fetch. src/components/api-keys/AuditLogTable.tsx:9
  return (
    <section>
      {logs.map((log) => ( // Stable rendering over provided data. src/components/api-keys/AuditLogTable.tsx:14
        <article key={log.id}> // React key uses audit log id. src/components/api-keys/AuditLogTable.tsx:15
          <p>{log.summary}</p> // Human-readable audit event. src/components/api-keys/AuditLogTable.tsx:17
          <span>{log.action}</span> // Machine action label. src/components/api-keys/AuditLogTable.tsx:18
          <p>Actor: {log.actor?.email ?? "System"} | Target: {log.targetType} {log.apiKey?.name ?? log.targetId}</p> // Incident context. src/components/api-keys/AuditLogTable.tsx:20-22
        </article>
      ))}
    </section>
  );
}
```

**The Aha Moment:** Simple components are easiest to trust when all data arrives through props.  
**Socratic Checkpoint:**  
1. What prop does this component require?  
2. Does it fetch data?  
3. What makes each rendered item unique?  
4. How does it handle system actors?  
5. Why is target context important?  
How to self-grade: strong answers cite `src/components/api-keys/AuditLogTable.tsx:7-22` and connect audit context to incident review needs from `prisma/schema.prisma:125-143`.  
**Connects To:** Mission 6, because typed props matter; Mission 16, because composition uses simple children.

### Mission 5: Your First Node.js Route
**Tier:** Junior  
**Time Estimate:** 35 minutes  
**Goal:** Read a simple API route from request to service call.  
**The Concept:** A route handler is the intake window. It checks paperwork and sends the request to the policy desk.  
**Design Intent Before You Read the Code:** The audit logs route is protected by `withAuth`, awaits `orgId`, calls `auditLogService`, and returns `jsonOk` (`src/app/api/orgs/[orgId]/audit-logs/route.ts:1-16`).  
**Find It In The Code:** Open `src/app/api/orgs/[orgId]/audit-logs/route.ts:7-16`.

```ts
export const GET = withAuth<{ orgId: string }>(async (_request, { params, actor }) => { // Protected GET with typed params. src/app/api/orgs/[orgId]/audit-logs/route.ts:11
  const { orgId } = await params; // Pull tenant id from URL. src/app/api/orgs/[orgId]/audit-logs/route.ts:12
  const logs = await auditLogService.listAuditLogs(actor, orgId); // Service checks permission and reads repo. src/app/api/orgs/[orgId]/audit-logs/route.ts:14
  return jsonOk(logs); // Consistent { data } response. src/app/api/orgs/[orgId]/audit-logs/route.ts:15
});
```

**The Aha Moment:** A good route is short because it delegates decisions to shared layers.  
**Socratic Checkpoint:**  
1. What wrapper protects this route?  
2. Where does `orgId` come from?  
3. Which service is called?  
4. What response helper is used?  
5. Where are errors translated?  
How to self-grade: strong answers cite `src/app/api/orgs/[orgId]/audit-logs/route.ts:7-16`, `src/lib/auth/withAuth.ts:19-30`, and `src/lib/http/route-handler.ts:16-24`.  
**Connects To:** Mission 13, because wrappers form middleware; Mission 12, because route shape is API contract.

### Mission 6: Props Are a Typed Contract
**Tier:** Junior  
**Time Estimate:** 25 minutes  
**Goal:** See how props move route state into UI.  
**The Concept:** Props are the work order handed from one station to the next. If the org id falls off the work order, the key cabinet request becomes unsafe.  
**Design Intent Before You Read the Code:** `OrganizationKeysPage` receives route params, passes `organizationId` to `AppShell` and `ApiKeyListScreen`, and those children use it for links/fetches (`src/app/orgs/[orgId]/keys/page.tsx:4-16`, `src/components/layout/AppShell.tsx:9-17`, `src/components/api-keys/ApiKeyListScreen.tsx:18-24`).  
**Find It In The Code:** Open those files and trace `orgId`.

```tsx
export default async function OrganizationKeysPage({ params }: { params: Promise<{ orgId: string }> }) { // Route contract. src/app/orgs/[orgId]/keys/page.tsx:4-8
  const { orgId } = await params; // Extract tenant id. src/app/orgs/[orgId]/keys/page.tsx:9
  return (
    <AppShell organizationId={orgId} title="API Key Inventory"> // Layout needs org id for nav links. src/app/orgs/[orgId]/keys/page.tsx:12
      <ApiKeyListScreen organizationId={orgId} /> // Screen needs org id for data hooks. src/app/orgs/[orgId]/keys/page.tsx:13
    </AppShell>
  );
}
```

**The Aha Moment:** The same org id drives navigation, fetching, authorization, and tenant-bound database access.  
**Socratic Checkpoint:**  
1. What is the route param type?  
2. Which child components receive the org id?  
3. What does `AppShell` use it for?  
4. What does `ApiKeyListScreen` use it for?  
5. What layer later rechecks it server-side?  
How to self-grade: strong answers cite `src/app/orgs/[orgId]/keys/page.tsx:4-16`, `src/components/layout/AppShell.tsx:29-35`, `src/components/api-keys/ApiKeyListScreen.tsx:18-24`, and `src/repositories/apiKeyRepository.ts:49-82`.  
**Connects To:** Mission 7, because data follows props; Mission 14, because full-stack traces start with route params.

### Mission 7: Following Data Into the App
**Tier:** Junior  
**Time Estimate:** 40 minutes  
**Goal:** Trace key list data from component to hook to route.  
**The Concept:** The inventory table is a live printout from the vault ledger, not hard-coded display data.  
**Design Intent Before You Read the Code:** `ApiKeyListScreen` owns search text and calls `useApiKeys`; `useApiKeys` serializes query params and fetches the org-scoped endpoint; the route validates the query and delegates to `apiKeyService` (`src/components/api-keys/ApiKeyListScreen.tsx:18-48`, `src/hooks/useApiKeys.ts:25-42`, `src/app/api/orgs/[orgId]/api-keys/route.ts:14-24`).  
**Find It In The Code:** Open the three files above.

```tsx
const [search, setSearch] = useState(""); // Local UI filter text. src/components/api-keys/ApiKeyListScreen.tsx:19
const apiKeys = useApiKeys(organizationId, { search: search || undefined }); // Server-backed key inventory query. src/components/api-keys/ApiKeyListScreen.tsx:20-22
{apiKeys.data ? <ApiKeyTable organizationId={organizationId} apiKeys={apiKeys.data} /> : null} // Data becomes rows. src/components/api-keys/ApiKeyListScreen.tsx:48
```

```ts
queryString.set("search", filters.search); // Search becomes URL query. src/hooks/useApiKeys.ts:28-30
fetchJson<ApiKeyListItem[]>(`/api/orgs/${organizationId}/api-keys${queryString.toString() ? `?${queryString.toString()}` : ""}`) // Typed fetch. src/hooks/useApiKeys.ts:39-41
```

**The Aha Moment:** Search is not a visual-only filter; it becomes a validated server query.  
**Socratic Checkpoint:**  
1. Where is search stored?  
2. How is it serialized?  
3. Which route receives it?  
4. Which schema validates it?  
5. Which repository fields are searched?  
How to self-grade: strong answers cite `src/components/api-keys/ApiKeyListScreen.tsx:18-37`, `src/hooks/useApiKeys.ts:25-42`, `src/app/api/orgs/[orgId]/api-keys/route.ts:16-19`, `src/lib/validation/apiKeySchemas.ts:22-25`, and `src/repositories/apiKeyRepository.ts:55-61`.  
**Connects To:** Mission 9, because data has a home; Mission 14, because this is part of the full-stack trace.

### Mission 8: Navigation Is the App's Skeleton
**Tier:** Junior  
**Time Estimate:** 25 minutes  
**Goal:** Understand how users move from login to org overview to key detail.  
**The Concept:** Navigation is the hallway map of the key facility. It decides which counter the user reaches next.  
**Design Intent Before You Read the Code:** Login redirects to an org page after session creation; app shell links to overview and API keys; table rows link to key detail (`src/components/api-keys/LoginForm.tsx:48-58`, `src/components/layout/AppShell.tsx:29-35`, `src/components/api-keys/ApiKeyTable.tsx:30-36`).  
**Find It In The Code:** Open those ranges.

```tsx
router.push(`/orgs/${response.organization.id}`); // Login success sends user into active org. src/components/api-keys/LoginForm.tsx:56
router.refresh(); // Refreshes server/client state after cookie write. src/components/api-keys/LoginForm.tsx:57
```

```tsx
<Link href={`/orgs/${organizationId}/keys/${apiKey.id}`}>{apiKey.name}</Link> // Inventory row opens detail page. src/components/api-keys/ApiKeyTable.tsx:33-35
```

**The Aha Moment:** Routes encode product workflow: login, organization, inventory, detail.  
**Socratic Checkpoint:**  
1. Where does login navigate?  
2. Why call `router.refresh`?  
3. Which links are in `AppShell`?  
4. Where does a table row link?  
5. Which page renders `KeyDetailScreen`?  
How to self-grade: strong answers cite `src/components/api-keys/LoginForm.tsx:56-57`, `src/components/layout/AppShell.tsx:29-35`, `src/components/api-keys/ApiKeyTable.tsx:33-35`, and `src/app/orgs/[orgId]/keys/[keyId]/page.tsx:4-16`.  
**Connects To:** Mission 14, because full-stack features start with user navigation; Mission 18, because routes reveal product decisions.
