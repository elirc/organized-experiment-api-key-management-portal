"use client";

/**
 * Composes the key list, creation form, and audit feed for one organization.
 * Called by: `src/app/orgs/[orgId]/page.tsx` and `src/app/orgs/[orgId]/keys/page.tsx`.
 * Calls: React Query hooks and presentational child components.
 * Junior engineers often get this wrong by letting a screen component own business rules instead of delegating them to hooks and services.
 */
import { useState } from "react";

import { useApiKeys } from "@/hooks/useApiKeys";
import { useAuditLogs } from "@/hooks/useAuditLogs";

import { ApiKeyTable } from "./ApiKeyTable";
import { AuditLogTable } from "./AuditLogTable";
import { CreateApiKeyForm } from "./CreateApiKeyForm";

export function ApiKeyListScreen({ organizationId }: { organizationId: string }) {
  const [search, setSearch] = useState("");
  const apiKeys = useApiKeys(organizationId, {
    search: search || undefined
  });
  const auditLogs = useAuditLogs(organizationId);

  return (
    <div className="grid gap-8">
      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <CreateApiKeyForm organizationId={organizationId} />
        <section className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-panel">
          <h2 className="font-serif text-2xl text-ink">Browse Keys</h2>
          <p className="mt-2 text-sm text-ink/70">Search by name or prefix to review the org inventory.</p>
          <input
            className="mt-5 w-full rounded-2xl border border-ink/10 px-4 py-3"
            placeholder="Search keys..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="mt-6 grid gap-4 rounded-2xl bg-sand/70 p-5 text-sm text-ink/75">
            <p>Owner/Admin can manage every key in the tenant.</p>
            <p>Developers can create and rotate only the keys they created.</p>
            <p>Auditors can inspect metadata and audit logs but cannot mutate keys.</p>
          </div>
        </section>
      </div>

      {apiKeys.isLoading ? <p className="text-sm text-ink/70">Loading keys...</p> : null}
      {apiKeys.error ? <p className="text-sm text-ember">{apiKeys.error.message}</p> : null}
      {apiKeys.data ? <ApiKeyTable organizationId={organizationId} apiKeys={apiKeys.data} /> : null}

      {auditLogs.isLoading ? <p className="text-sm text-ink/70">Loading audit logs...</p> : null}
      {auditLogs.error ? <p className="text-sm text-ember">{auditLogs.error.message}</p> : null}
      {auditLogs.data ? <AuditLogTable logs={auditLogs.data} /> : null}
    </div>
  );
}
