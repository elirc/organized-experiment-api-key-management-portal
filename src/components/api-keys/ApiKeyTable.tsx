/**
 * Renders the org-scoped API key inventory.
 * Called by: `ApiKeyListScreen`.
 * Calls: presentational formatting and Next links.
 * Junior engineers often get this wrong by rendering secrets or raw hashes in the list view instead of safe metadata like prefix and status.
 */
import Link from "next/link";

import type { ApiKeyListItem } from "@/types/api";

export function ApiKeyTable({ organizationId, apiKeys }: { organizationId: string; apiKeys: ApiKeyListItem[] }) {
  return (
    <section className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 shadow-panel">
      <div className="border-b border-ink/5 px-6 py-5">
        <h2 className="font-serif text-2xl text-ink">Key Inventory</h2>
        <p className="mt-2 text-sm text-ink/70">Prefixes and metadata are readable; plaintext secrets are never stored or re-shown.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-mist/70 text-ink/70">
            <tr>
              <th className="px-6 py-4 font-medium">Key</th>
              <th className="px-6 py-4 font-medium">Scopes</th>
              <th className="px-6 py-4 font-medium">Rate Limit</th>
              <th className="px-6 py-4 font-medium">Owner</th>
              <th className="px-6 py-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {apiKeys.map((apiKey) => (
              <tr key={apiKey.id} className="border-t border-ink/5 align-top">
                <td className="px-6 py-5">
                  <Link className="font-semibold text-ocean hover:underline" href={`/orgs/${organizationId}/keys/${apiKey.id}`}>
                    {apiKey.name}
                  </Link>
                  <div className="mt-1 font-mono text-xs text-ink/55">{apiKey.prefix}</div>
                  <div className="mt-2 text-xs text-ink/65">{apiKey.description}</div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap gap-2">
                    {apiKey.scopes.map((scope) => (
                      <span key={scope} className="rounded-full bg-mist px-3 py-1 text-xs font-medium text-ocean">
                        {scope}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-5 text-ink/75">
                  {apiKey.requestsPerWindow} req / {apiKey.windowSeconds}s
                </td>
                <td className="px-6 py-5 text-ink/75">{apiKey.createdBy.name}</td>
                <td className="px-6 py-5">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      apiKey.status === "ACTIVE" ? "bg-leaf/10 text-leaf" : "bg-ember/10 text-ember"
                    }`}
                  >
                    {apiKey.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
