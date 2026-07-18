"use client";

/**
 * Hosts config update, rotation, and revoke actions for one API key.
 * Called by: `src/app/orgs/[orgId]/keys/[keyId]/page.tsx`.
 * Calls: key detail React Query hooks.
 * Junior engineers often get this wrong by not reflecting status transitions in the UI after a mutation, which hides whether a revoke or rotate actually succeeded.
 */
import { FormEvent, useState } from "react";
import { ApiScope } from "@prisma/client";

import { useApiKeyDetail, useRotateApiKey, useUpdateApiKey } from "@/hooks/useApiKeyDetails";
import { useAuditLogs } from "@/hooks/useAuditLogs";

import { AuditLogTable } from "./AuditLogTable";

const scopeOptions = Object.values(ApiScope);

export function KeyDetailScreen({ organizationId, keyId }: { organizationId: string; keyId: string }) {
  const apiKeyQuery = useApiKeyDetail(organizationId, keyId);
  const updateMutation = useUpdateApiKey(organizationId, keyId);
  const rotateMutation = useRotateApiKey(organizationId, keyId);
  const auditLogsQuery = useAuditLogs(organizationId);
  const [latestRotatedSecret, setLatestRotatedSecret] = useState<string | null>(null);

  if (apiKeyQuery.isLoading) {
    return <p className="text-sm text-ink/70">Loading API key details...</p>;
  }

  if (apiKeyQuery.error || !apiKeyQuery.data) {
    return <p className="text-sm text-ember">{apiKeyQuery.error?.message ?? "Unable to load API key."}</p>;
  }

  const apiKey = apiKeyQuery.data;

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    await updateMutation.mutateAsync({
      action: "update",
      name: String(formData.get("name")),
      description: String(formData.get("description") || ""),
      scopes: formData.getAll("scopes").map(String),
      rateLimit: {
        requestsPerWindow: Number(formData.get("requestsPerWindow")),
        windowSeconds: Number(formData.get("windowSeconds"))
      },
      expiresAt: String(formData.get("expiresAt") || "") || null
    });
  }

  async function handleRotate() {
    const response = await rotateMutation.mutateAsync("Routine credential rotation after deployment.");
    setLatestRotatedSecret(response.secret.plaintext);
  }

  async function handleRevoke() {
    await updateMutation.mutateAsync({
      action: "revoke",
      reason: "Credential retired because the integration has been decommissioned."
    });
  }

  return (
    <div className="grid gap-8">
      <section className="grid gap-6 rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-panel lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-ocean/60">{apiKey.status}</p>
          <h2 className="mt-3 font-serif text-3xl text-ink">{apiKey.name}</h2>
          <p className="mt-3 text-sm text-ink/70">{apiKey.description}</p>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-mist px-4 py-4">
              <dt className="text-xs uppercase tracking-[0.25em] text-ocean/60">Prefix</dt>
              <dd className="mt-2 font-mono text-sm text-ink">{apiKey.prefix}</dd>
            </div>
            <div className="rounded-2xl bg-mist px-4 py-4">
              <dt className="text-xs uppercase tracking-[0.25em] text-ocean/60">Rate Limit</dt>
              <dd className="mt-2 text-sm text-ink">
                {apiKey.requestsPerWindow} requests / {apiKey.windowSeconds}s
              </dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            {apiKey.scopes.map((scope) => (
              <span key={scope} className="rounded-full bg-leaf/10 px-3 py-1 text-xs font-semibold text-leaf">
                {scope}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-ink p-5 text-white">
          <h3 className="font-serif text-2xl">Lifecycle Actions</h3>
          <p className="mt-3 text-sm text-white/75">Rotation returns a new secret once. Revocation is irreversible.</p>
          {latestRotatedSecret ? <p className="mt-4 break-all rounded-2xl bg-white/10 px-4 py-3 font-mono text-xs">{latestRotatedSecret}</p> : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="rounded-full bg-sand px-4 py-3 text-sm font-semibold text-ink" onClick={handleRotate}>
              {rotateMutation.isPending ? "Rotating..." : "Rotate Key"}
            </button>
            <button className="rounded-full bg-ember px-4 py-3 text-sm font-semibold text-white" onClick={handleRevoke}>
              {updateMutation.isPending ? "Saving..." : "Revoke Key"}
            </button>
          </div>
          {updateMutation.error ? <p className="mt-4 text-sm text-[#ffd3cb]">{updateMutation.error.message}</p> : null}
          {rotateMutation.error ? <p className="mt-4 text-sm text-[#ffd3cb]">{rotateMutation.error.message}</p> : null}
        </div>
      </section>

      <form className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-panel" onSubmit={handleUpdate}>
        <h3 className="font-serif text-2xl text-ink">Edit Configuration</h3>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <label className="grid gap-2 text-sm">
            Name
            <input className="rounded-2xl border border-ink/10 px-4 py-3" defaultValue={apiKey.name} name="name" />
          </label>
          <label className="grid gap-2 text-sm">
            Description
            <input className="rounded-2xl border border-ink/10 px-4 py-3" defaultValue={apiKey.description ?? ""} name="description" />
          </label>
          <label className="grid gap-2 text-sm">
            Requests Per Window
            <input
              className="rounded-2xl border border-ink/10 px-4 py-3"
              defaultValue={apiKey.requestsPerWindow}
              name="requestsPerWindow"
              type="number"
            />
          </label>
          <label className="grid gap-2 text-sm">
            Window Seconds
            <input
              className="rounded-2xl border border-ink/10 px-4 py-3"
              defaultValue={apiKey.windowSeconds}
              name="windowSeconds"
              type="number"
            />
          </label>
          <label className="grid gap-2 text-sm lg:col-span-2">
            Expires At
            <input
              className="rounded-2xl border border-ink/10 px-4 py-3"
              defaultValue={apiKey.expiresAt ? new Date(apiKey.expiresAt).toISOString().slice(0, 16) : ""}
              name="expiresAt"
              type="datetime-local"
            />
          </label>
        </div>
        <fieldset className="mt-6 grid gap-3">
          <legend className="text-sm font-medium text-ink">Scopes</legend>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {scopeOptions.map((scope) => (
              <label key={scope} className="flex items-center gap-3 rounded-2xl border border-ink/10 px-4 py-3 text-sm">
                <input defaultChecked={apiKey.scopes.includes(scope)} name="scopes" type="checkbox" value={scope} />
                <span>{scope}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="mt-6 rounded-full bg-ocean px-5 py-3 font-semibold text-white" disabled={updateMutation.isPending} type="submit">
          Save Configuration
        </button>
      </form>

      <section className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-panel">
        <h3 className="font-serif text-2xl text-ink">Recent Rotations</h3>
        <div className="mt-5 space-y-3">
          {apiKey.recentRotations.map((rotation) => (
            <article key={rotation.id} className="rounded-2xl bg-mist px-4 py-4 text-sm text-ink/75">
              <p className="font-medium text-ink">{rotation.rotatedBy.email} rotated the key.</p>
              <p className="mt-1">Previous prefix: {rotation.previousPrefix}</p>
              <p className="mt-1">Reason: {rotation.reason ?? "No reason recorded."}</p>
            </article>
          ))}
        </div>
      </section>

      {auditLogsQuery.data ? <AuditLogTable logs={auditLogsQuery.data.filter((log) => log.targetId === keyId)} /> : null}
    </div>
  );
}
