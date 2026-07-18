"use client";

/**
 * Collects the minimum configuration needed to create a new API key.
 * Called by: `ApiKeyListScreen`.
 * Calls: `useCreateApiKey()` mutation from `src/hooks/useApiKeys.ts`.
 * Junior engineers often get this wrong by not surfacing the returned secret immediately, which makes a one-time credential impossible to recover.
 */
import { FormEvent, useState } from "react";
import { ApiScope } from "@prisma/client";

import { useCreateApiKey } from "@/hooks/useApiKeys";
import type { CreatedApiKeyResponse } from "@/types/api";

const scopeOptions = Object.values(ApiScope);

export function CreateApiKeyForm({ organizationId }: { organizationId: string }) {
  const createMutation = useCreateApiKey(organizationId);
  const [latestSecret, setLatestSecret] = useState<CreatedApiKeyResponse["secret"] | null>(null);
  const [name, setName] = useState("New integration key");
  const [description, setDescription] = useState("Used by a backend integration.");
  const [requestsPerWindow, setRequestsPerWindow] = useState(600);
  const [windowSeconds, setWindowSeconds] = useState(60);
  const [scopes, setScopes] = useState<string[]>([ApiScope.READ_EVENTS, ApiScope.WRITE_EVENTS]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const response = await createMutation.mutateAsync({
      name,
      description,
      scopes,
      rateLimit: { requestsPerWindow, windowSeconds }
    });

    setLatestSecret(response.secret);
  }

  return (
    <section className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-panel">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-ink">Create API Key</h2>
          <p className="mt-2 text-sm text-ink/70">Scopes and rate limits are part of the key record, not scattered config.</p>
        </div>
        {latestSecret ? (
          <div className="max-w-sm rounded-2xl bg-leaf/10 px-4 py-3 text-sm text-leaf">
            <div className="font-semibold">Copy this secret now</div>
            <div className="mt-1 break-all font-mono text-xs">{latestSecret.plaintext}</div>
          </div>
        ) : null}
      </div>

      <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-2 text-sm">
          Name
          <input className="rounded-2xl border border-ink/10 px-4 py-3" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">
          Description
          <textarea
            className="min-h-24 rounded-2xl border border-ink/10 px-4 py-3"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            Requests Per Window
            <input
              className="rounded-2xl border border-ink/10 px-4 py-3"
              type="number"
              value={requestsPerWindow}
              onChange={(event) => setRequestsPerWindow(Number(event.target.value))}
            />
          </label>
          <label className="grid gap-2 text-sm">
            Window Seconds
            <input
              className="rounded-2xl border border-ink/10 px-4 py-3"
              type="number"
              value={windowSeconds}
              onChange={(event) => setWindowSeconds(Number(event.target.value))}
            />
          </label>
        </div>
        <fieldset className="grid gap-3">
          <legend className="text-sm font-medium text-ink">Scopes</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {scopeOptions.map((scope) => {
              const checked = scopes.includes(scope);

              return (
                <label key={scope} className="flex items-center gap-3 rounded-2xl border border-ink/10 px-4 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      setScopes((currentScopes) =>
                        checked ? currentScopes.filter((currentScope) => currentScope !== scope) : [...currentScopes, scope]
                      );
                    }}
                  />
                  <span>{scope}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {createMutation.error ? <p className="text-sm text-ember">{createMutation.error.message}</p> : null}
        <button className="w-fit rounded-full bg-ocean px-5 py-3 font-semibold text-white" disabled={createMutation.isPending} type="submit">
          {createMutation.isPending ? "Creating..." : "Create Key"}
        </button>
      </form>
    </section>
  );
}
