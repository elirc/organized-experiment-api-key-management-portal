# User Stories

## Story 1: Show Last Rotation In The Inventory
**Difficulty:** Easy  
**Estimated Time:** 1 hour  
**Skills You'll Practice:** reading response types, rendering existing fields, formatting dates  
**The Story:** As an operations user, I want to see when each key was last rotated so that I can spot stale credentials quickly.  
**Acceptance Criteria:**
- [ ] The key inventory table shows a "Last Rotated" column.
- [ ] Each row displays `lastRotatedAt` from the existing key list item.
- [ ] The column does not display secret material or hashes.
**Files You'll Likely Touch:** `src/components/api-keys/ApiKeyTable.tsx` renders inventory rows (`src/components/api-keys/ApiKeyTable.tsx:11-68`); `src/types/api.ts` already includes `lastRotatedAt` on `ApiKeyListItem` (`src/types/api.ts:31-49`).  
**High-Level Implementation Plan:**
1. In `ApiKeyTable`, add a table header after Status or Rate Limit for "Last Rotated" (`src/components/api-keys/ApiKeyTable.tsx:20-27`).
2. In the row map, render `new Date(apiKey.lastRotatedAt).toLocaleDateString()` in the matching column (`src/components/api-keys/ApiKeyTable.tsx:30-61`).
3. Confirm you are using `lastRotatedAt`, not `secretHash`, because the list type exposes safe metadata only (`src/types/api.ts:31-49`).
**Tips:**
- `ApiKeyListItem` already has `lastRotatedAt`; no backend change is needed (`src/types/api.ts:31-49`).
- Follow the style of the Rate Limit and Owner cells (`src/components/api-keys/ApiKeyTable.tsx:48-52`).
- Keep date formatting simple for this first story.
**What Could Go Wrong:**
- Rendering a raw `Date` object can look unpolished; convert to a string.
- Adding a header without a matching row cell will misalign the table.
**Stretch Goal:** Add a tooltip-style title with the full ISO timestamp.  
**Connects To:** Story 2, because both improve inventory scanning using existing fields.

## Story 2: Add Expiration Status To Key Detail
**Difficulty:** Easy  
**Estimated Time:** 1.5 hours  
**Skills You'll Practice:** conditional rendering, date comparisons, detail view reading  
**The Story:** As an admin, I want the key detail page to tell me whether a key expires so that I can plan rotation or cleanup.  
**Acceptance Criteria:**
- [ ] Key detail shows "No expiration" when `expiresAt` is null.
- [ ] Key detail shows a formatted expiration date when `expiresAt` exists.
- [ ] Expired dates are visually distinguishable from future dates.
**Files You'll Likely Touch:** `src/components/api-keys/KeyDetailScreen.tsx` renders detail metadata and edit form (`src/components/api-keys/KeyDetailScreen.tsx:65-147`); `src/types/api.ts` includes `expiresAt` in `ApiKeyDetail` (`src/types/api.ts:51-64`).  
**High-Level Implementation Plan:**
1. In `KeyDetailScreen`, compute expiration display after `const apiKey = apiKeyQuery.data` (`src/components/api-keys/KeyDetailScreen.tsx:34-35`).
2. Add a third detail tile near Prefix and Rate Limit (`src/components/api-keys/KeyDetailScreen.tsx:72-83`).
3. Use `apiKey.expiresAt` to decide between no expiration, future date, and expired.
**Tips:**
- The edit form already formats `expiresAt` for `datetime-local`; reuse that date conversion idea (`src/components/api-keys/KeyDetailScreen.tsx:139-146`).
- Keep this UI-only; the backend already returns `expiresAt` (`src/services/apiKeyService.ts:45-67`, `src/types/api.ts:51-64`).
- Do not change schema for this story.
**What Could Go Wrong:**
- Timezone formatting can confuse users; include date and time if possible.
- `expiresAt` may be a string or `Date`, so wrap it with `new Date(...)`.
**Stretch Goal:** Add an "Expires soon" style for dates within 7 days.  
**Connects To:** Story 3, because both add safe user-facing context without changing backend contracts.

## Story 3: Improve Empty States
**Difficulty:** Easy  
**Estimated Time:** 1.5 hours  
**Skills You'll Practice:** conditional rendering, user experience, component responsibility  
**The Story:** As a new user, I want useful empty states when there are no keys or audit logs so that the page does not feel broken.  
**Acceptance Criteria:**
- [ ] Key table area shows a clear message when `apiKeys.data` is an empty array.
- [ ] Audit log area shows a clear message when `auditLogs.data` is an empty array.
- [ ] Loading and error states still behave as before.
**Files You'll Likely Touch:** `src/components/api-keys/ApiKeyListScreen.tsx` controls loading/error/data branches (`src/components/api-keys/ApiKeyListScreen.tsx:46-52`); `src/components/api-keys/AuditLogTable.tsx` renders audit entries (`src/components/api-keys/AuditLogTable.tsx:9-28`).  
**High-Level Implementation Plan:**
1. In `ApiKeyListScreen`, distinguish data exists from data length > 0 for keys (`src/components/api-keys/ApiKeyListScreen.tsx:46-48`).
2. Add a message where `ApiKeyTable` would render if key list is empty.
3. Add equivalent empty behavior for audit logs, either in `ApiKeyListScreen` or inside `AuditLogTable` (`src/components/api-keys/ApiKeyListScreen.tsx:50-52`, `src/components/api-keys/AuditLogTable.tsx:13-24`).
**Tips:**
- Keep the message domain-specific, such as "No API keys yet for this organization."
- Preserve current error rendering (`src/components/api-keys/ApiKeyListScreen.tsx:47`, `src/components/api-keys/ApiKeyListScreen.tsx:51`).
- Do not fetch differently; only render differently.
**What Could Go Wrong:**
- Treating `undefined` and empty arrays the same can hide loading states.
- Putting empty logic inside the table body may still render headers when you do not want them.
**Stretch Goal:** Add a call-to-action that focuses the Create API Key form.  
**Connects To:** Story 4, because better scanning leads into filtering.

## Story 4: Add Status Filter To Inventory
**Difficulty:** Medium  
**Estimated Time:** 2.5 hours  
**Skills You'll Practice:** local state, hook filters, query params, existing validation  
**The Story:** As an admin, I want to filter keys by active or revoked status so that I can review live credentials separately from retired ones.  
**Acceptance Criteria:**
- [ ] Inventory screen has a status filter with All, Active, and Revoked.
- [ ] Selecting Active sends `status=ACTIVE` to the existing list endpoint.
- [ ] Selecting Revoked sends `status=REVOKED` to the existing list endpoint.
- [ ] All clears the status filter.
**Files You'll Likely Touch:** `src/components/api-keys/ApiKeyListScreen.tsx` owns search and hook call (`src/components/api-keys/ApiKeyListScreen.tsx:18-37`); `src/hooks/useApiKeys.ts` already supports optional status (`src/hooks/useApiKeys.ts:25-42`); `src/lib/validation/apiKeySchemas.ts` already validates status (`src/lib/validation/apiKeySchemas.ts:22-25`).  
**High-Level Implementation Plan:**
1. Add local `status` state in `ApiKeyListScreen`.
2. Pass `{ search: ..., status: status || undefined }` to `useApiKeys`.
3. Add a small select or segmented control near the search input.
4. Confirm no backend change is needed because hook and schema already support `status`.
**Tips:**
- Use `"ACTIVE" | "REVOKED" | ""` as a simple local UI type.
- The hook already serializes status when present (`src/hooks/useApiKeys.ts:32-34`).
- The route already reads status from search params (`src/app/api/orgs/[orgId]/api-keys/route.ts:16-18`).
**What Could Go Wrong:**
- Passing an empty string instead of `undefined` will fail Zod enum validation.
- Using lowercase values will fail the existing schema.
**Stretch Goal:** Persist the filter in the URL query string.  
**Connects To:** Story 5, because both add read-only UI features using existing data.

## Story 5: Add Audit Log Action Filter
**Difficulty:** Medium  
**Estimated Time:** 3 hours  
**Skills You'll Practice:** derived state, filtering arrays, audit domain understanding  
**The Story:** As an auditor, I want to filter audit logs by action so that I can review login, create, rotate, revoke, and update events separately.  
**Acceptance Criteria:**
- [ ] Audit log area has an action filter.
- [ ] Filtering happens without changing backend behavior.
- [ ] All existing audit log rows still render correctly.
- [ ] Empty filtered result shows a useful message.
**Files You'll Likely Touch:** `src/components/api-keys/ApiKeyListScreen.tsx` receives `auditLogs.data` (`src/components/api-keys/ApiKeyListScreen.tsx:23-52`); `src/components/api-keys/AuditLogTable.tsx` renders logs (`src/components/api-keys/AuditLogTable.tsx:9-28`); `src/types/api.ts` defines `AuditLogItem.action` as string (`src/types/api.ts:96-113`).  
**High-Level Implementation Plan:**
1. Add `auditAction` local state in `ApiKeyListScreen`.
2. Build a filtered list from `auditLogs.data` before rendering `AuditLogTable`.
3. Add an action select near the audit section.
4. Add empty filtered state handling.
**Tips:**
- Audit actions come from Prisma enum values like `KEY_CREATED` and `KEY_ROTATED` (`prisma/schema.prisma:35-41`).
- Keep filtering client-side for this story because audit logs are already capped at 100 (`src/repositories/auditLogRepository.ts:29-46`).
- Avoid changing `AuditLogItem.action` unless you are ready to propagate types.
**What Could Go Wrong:**
- Filtering before checking `auditLogs.data` exists can throw.
- Using display labels instead of enum values can make comparisons fail.
**Stretch Goal:** Show counts per action next to each filter option.  
**Connects To:** Story 6, because server-side filtering is the next step.

## Story 6: Add Targeted Audit Log Endpoint Filtering
**Difficulty:** Medium  
**Estimated Time:** 4 hours  
**Skills You'll Practice:** API query params, validation, repository filtering, hook design  
**The Story:** As a key detail viewer, I want the detail page to load only audit logs for that key so that it does not fetch unrelated organization history.  
**Acceptance Criteria:**
- [ ] Audit log endpoint accepts optional `targetId`.
- [ ] Repository filters by `organizationId` and `targetId` when provided.
- [ ] Key detail page uses targeted audit fetch instead of client-side filtering.
- [ ] Existing org-wide audit log behavior still works.
**Files You'll Likely Touch:** `src/app/api/orgs/[orgId]/audit-logs/route.ts` handles audit log GET (`src/app/api/orgs/[orgId]/audit-logs/route.ts:11-16`); `src/services/auditLogService.ts` delegates audit reads (`src/services/auditLogService.ts:13-22`); `src/repositories/auditLogRepository.ts` performs query (`src/repositories/auditLogRepository.ts:29-46`); `src/hooks/useAuditLogs.ts` fetches logs (`src/hooks/useAuditLogs.ts:14-19`); `src/components/api-keys/KeyDetailScreen.tsx` currently filters by key id (`src/components/api-keys/KeyDetailScreen.tsx:178`).  
**High-Level Implementation Plan:**
1. Add a Zod schema or simple validation for optional `targetId` in the route.
2. Pass `{ targetId }` from route to `auditLogService.listAuditLogs`.
3. Update repository `where` clause to include `targetId` when provided.
4. Update `useAuditLogs` to accept optional filters and include them in query key and URL.
5. Update `KeyDetailScreen` to call `useAuditLogs(organizationId, { targetId: keyId })` and remove client-side filter.
**Tips:**
- Preserve `organizationId` in every audit query (`src/repositories/auditLogRepository.ts:29-33`).
- Include filters in React Query key to avoid cache collisions (`src/hooks/useAuditLogs.ts:14-18`).
- Keep org-wide list behavior for `ApiKeyListScreen` (`src/components/api-keys/ApiKeyListScreen.tsx:23-52`).
**What Could Go Wrong:**
- Forgetting `targetId` in query key can show stale org-wide logs on detail.
- Removing the org filter while adding target filter would create a tenant leak.
**Stretch Goal:** Add `action` as a server-side audit filter too.  
**Connects To:** Story 7, because both introduce new API behavior.

## Story 7: Add Update Reason To Configuration Changes
**Difficulty:** Medium  
**Estimated Time:** 4.5 hours  
**Skills You'll Practice:** form updates, Zod schemas, audit metadata, service changes  
**The Story:** As an auditor, I want configuration updates to include a reason so that audit logs explain why a key changed.  
**Acceptance Criteria:**
- [ ] Edit Configuration form includes a required reason field for updates.
- [ ] PATCH update schema validates the reason.
- [ ] Audit metadata and/or summary includes the reason.
- [ ] Revoke reason behavior still works.
**Files You'll Likely Touch:** `src/components/api-keys/KeyDetailScreen.tsx` submits update form (`src/components/api-keys/KeyDetailScreen.tsx:36-51`, `src/components/api-keys/KeyDetailScreen.tsx:110-163`); `src/hooks/useApiKeyDetails.ts` defines update input (`src/hooks/useApiKeyDetails.ts:14-29`); `src/lib/validation/apiKeySchemas.ts` defines update/revoke schema (`src/lib/validation/apiKeySchemas.ts:35-49`); `src/services/apiKeyService.ts` writes update audit metadata (`src/services/apiKeyService.ts:168-224`).  
**High-Level Implementation Plan:**
1. Add a `reason` input to the update form.
2. Include `reason` in `handleUpdate` payload.
3. Add `reason` to update branch schema with min/max length.
4. Add `reason` to service `UpdateApiKeyInput`.
5. Include reason in audit metadata and summary.
6. Add a validation test for missing/short update reason.
**Tips:**
- Do not mix update reason with revoke reason branch; the schema is a discriminated union (`src/lib/validation/apiKeySchemas.ts:35-49`).
- Follow existing revoke reason validation style (`src/lib/validation/apiKeySchemas.ts:45-48`).
- Audit metadata already records fields like scopes/rateLimit/expiresAt (`src/services/apiKeyService.ts:195-209`).
**What Could Go Wrong:**
- Making reason required in TypeScript but optional in Zod causes drift.
- Forgetting frontend hook type update can make the form payload fail compile.
**Stretch Goal:** Show the update reason in `AuditLogTable`.  
**Connects To:** Story 8, because audit detail leads naturally into schema-backed lifecycle work.

## Story 8: Add Key Tags
**Difficulty:** Hard  
**Estimated Time:** 8 hours  
**Skills You'll Practice:** Prisma schema changes, migration, API contracts, forms, table rendering, tests  
**The Story:** As an organization admin, I want to tag API keys by environment or team so that I can find and manage related credentials.  
**Acceptance Criteria:**
- [ ] API keys can store zero or more tags.
- [ ] Create and update forms support tags.
- [ ] Inventory table displays tags.
- [ ] List endpoint can search by tag.
- [ ] Tests cover validation and tenant-safe query behavior.
**Files You'll Likely Touch:** `prisma/schema.prisma` defines `ApiKey` fields (`prisma/schema.prisma:81-108`); `src/lib/validation/apiKeySchemas.ts` validates create/update/list inputs (`src/lib/validation/apiKeySchemas.ts:22-52`); `src/types/api.ts` defines key response shapes (`src/types/api.ts:31-64`); `src/components/api-keys/CreateApiKeyForm.tsx` and `KeyDetailScreen.tsx` handle forms (`src/components/api-keys/CreateApiKeyForm.tsx:17-117`, `src/components/api-keys/KeyDetailScreen.tsx:36-163`); `src/services/apiKeyService.ts` maps input/output (`src/services/apiKeyService.ts:70-329`); `src/repositories/apiKeyRepository.ts` reads/writes keys (`src/repositories/apiKeyRepository.ts:48-192`); tests live under `tests/` (`tests/validation-boundary.test.ts:5-20`, `tests/data-isolation.test.ts:5-27`).  
**High-Level Implementation Plan:**
1. Add a tags representation to `ApiKey` in Prisma.
2. Generate/migrate Prisma.
3. Extend create/update/list Zod schemas.
4. Extend shared response types.
5. Add form inputs for comma-separated tags.
6. Persist tags in service/repository create/update.
7. Render tags in table/detail.
8. Extend search query to include tags while keeping `organizationId`.
9. Add validation and repository tests.
**Tips:**
- Keep tenant binding in every query (`src/repositories/apiKeyRepository.ts:49-82`).
- Reuse the scopes UI pattern for multiple values (`src/components/api-keys/CreateApiKeyForm.tsx:87-109`).
- Update both list and detail response mapping (`src/services/apiKeyService.ts:45-67`, `src/services/apiKeyService.ts:78-92`).
**What Could Go Wrong:**
- Schema changes require migration and generated Prisma client.
- Searching tags incorrectly can produce slow or inaccurate queries.
- Forgetting to update response types breaks frontend assumptions.
**Stretch Goal:** Add a tag filter next to status/search.  
**Connects To:** Story 9, because both require full-stack domain changes.

## Story 9: Add Scheduled Rotation Reminders
**Difficulty:** Hard  
**Estimated Time:** 10 hours  
**Skills You'll Practice:** domain modeling, full-stack feature design, date validation, background-ready data, auditability  
**The Story:** As an admin, I want each key to have a next rotation due date so that I can proactively manage credential hygiene.  
**Acceptance Criteria:**
- [ ] API key model stores a nullable next rotation due date.
- [ ] Create and update forms allow setting the due date.
- [ ] Inventory shows overdue and upcoming rotation status.
- [ ] Key detail shows due date and recent rotations.
- [ ] API validation rejects invalid dates.
- [ ] Tests cover validation and revoked-key behavior if due date changes are attempted.
**Files You'll Likely Touch:** `prisma/schema.prisma` for model field (`prisma/schema.prisma:81-108`); `src/lib/validation/apiKeySchemas.ts` for date validation (`src/lib/validation/apiKeySchemas.ts:10-15`, `src/lib/validation/apiKeySchemas.ts:27-52`); `src/services/apiKeyService.ts` for create/update mapping and revoked guard (`src/services/apiKeyService.ts:105-224`); `src/repositories/apiKeyRepository.ts` for persistence (`src/repositories/apiKeyRepository.ts:109-143`); `src/types/api.ts` for responses (`src/types/api.ts:31-64`); `src/components/api-keys/CreateApiKeyForm.tsx`, `ApiKeyTable.tsx`, and `KeyDetailScreen.tsx` for UI (`src/components/api-keys/CreateApiKeyForm.tsx:17-117`, `src/components/api-keys/ApiKeyTable.tsx:11-68`, `src/components/api-keys/KeyDetailScreen.tsx:19-181`); `tests/state-transition.test.ts` for revoked behavior style (`tests/state-transition.test.ts:20-58`).  
**High-Level Implementation Plan:**
1. Add `nextRotationDueAt` to Prisma model.
2. Extend Zod create/update schemas using the existing date helper pattern.
3. Add service input/output mapping.
4. Add repository create/update fields.
5. Extend API response types.
6. Add create/update form fields.
7. Render due status in list and detail.
8. Add tests for invalid date and revoked-key update behavior.
**Tips:**
- Reuse `dateInputSchema` behavior for normalized dates (`src/lib/validation/apiKeySchemas.ts:10-15`).
- Respect existing revoked-key update guard (`src/services/apiKeyService.ts:178-180`).
- Keep the due date separate from actual `lastRotatedAt` (`prisma/schema.prisma:94`).
**What Could Go Wrong:**
- Confusing due date with last rotation date can mislead users.
- Allowing updates on revoked keys conflicts with current lifecycle rules.
- Client date input may produce timezone surprises.
**Stretch Goal:** Add a dashboard section for overdue keys.  
**Connects To:** Story 10, because scheduling opens the door to architectural performance/caching decisions.

## Story 10: Add Role-Aware UI And Session-Aware Caching
**Difficulty:** Expert  
**Estimated Time:** 14+ hours  
**Skills You'll Practice:** auth-driven UI, `/api/me`, permission modeling, cache design, product/security tradeoffs  
**The Story:** As a signed-in user, I want the UI to show only actions my role can perform so that I understand what is allowed before the server rejects me.  
**Acceptance Criteria:**
- [ ] Authenticated screens load current actor and org role from `/api/me`.
- [ ] Key lifecycle buttons are hidden or disabled based on role and ownership.
- [ ] Server-side permission checks remain authoritative.
- [ ] React Query cache keys avoid leaking role-specific state across organizations.
- [ ] Tests or documented manual scenarios cover owner, admin, auditor, and developer behavior.
**Files You'll Likely Touch:** `src/hooks/useSession.ts` reads `/api/me` (`src/hooks/useSession.ts:14-19`); `src/app/api/me/route.ts` returns actor and org roles (`src/app/api/me/route.ts:11-24`); `src/lib/auth/permissions.ts` defines server-side rules (`src/lib/auth/permissions.ts:20-68`); `src/components/api-keys/KeyDetailScreen.tsx` renders lifecycle buttons (`src/components/api-keys/KeyDetailScreen.tsx:97-103`); `src/components/api-keys/ApiKeyListScreen.tsx` renders role copy and create form (`src/components/api-keys/ApiKeyListScreen.tsx:25-48`); `src/hooks/useApiKeyDetails.ts` handles mutation invalidation (`src/hooks/useApiKeyDetails.ts:38-70`).  
**High-Level Implementation Plan:**
1. Decide where authenticated screens should call `useSession`.
2. Derive active organization role from `/api/me` response.
3. Create a client-side helper mirroring display-only permission affordances from server rules.
4. In `KeyDetailScreen`, disable/hide Rotate/Revoke/Save based on role and key creator.
5. In `ApiKeyListScreen`, hide or disable create form for users without create permission.
6. Keep server guards unchanged and authoritative.
7. Add role scenario tests where practical, or a manual verification matrix using seeded users.
8. Review React Query keys for organization-specific state.
**Tips:**
- Do not move real authorization into the UI; it already belongs in `permissions.ts` and services (`src/lib/auth/permissions.ts:20-68`, `src/services/apiKeyService.ts:70-329`).
- `/api/me` returns organizations with roles you can use for display decisions (`src/app/api/me/route.ts:15-23`, `src/types/api.ts:15-29`).
- Developer ownership depends on `createdBy.id`, already present in key types (`src/types/api.ts:44-48`).
**What Could Go Wrong:**
- UI-only checks can create a false sense of security if server checks are weakened.
- Forgetting organization id in query keys can mix state between tenants.
- Hiding buttons without explaining disabled state may frustrate auditors/developers.
**Stretch Goal:** Add a reusable `useOrgPermissions` hook for display-only permission checks.  
**Connects To:** Future architecture work, because this story introduces shared permission UI and cache policy choices.
