/**
 * Provides the shared page chrome for authenticated screens.
 * Called by: org-level page components under `src/app/orgs`.
 * Calls: pure presentational markup only.
 * Junior engineers often get this wrong by letting layout components fetch business data and slowly turning them into unreviewable god components.
 */
import Link from "next/link";

export function AppShell({
  title,
  organizationId,
  children
}: {
  title: string;
  organizationId: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,76,129,0.12),_transparent_35%),linear-gradient(180deg,_#f7fbff_0%,_#eef5f1_100%)] px-6 py-10 text-ink">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-panel backdrop-blur md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.32em] text-ocean/70">Keyrail</p>
            <h1 className="mt-2 font-serif text-4xl text-ink">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-ink/70">
              Tenant-aware API key operations with explicit scopes, rate limits, rotation history, and audit logs.
            </p>
          </div>
          <nav className="flex flex-wrap gap-3 text-sm font-medium">
            <Link className="rounded-full bg-mist px-4 py-2 text-ocean transition hover:bg-white" href={`/orgs/${organizationId}`}>
              Overview
            </Link>
            <Link className="rounded-full bg-mist px-4 py-2 text-ocean transition hover:bg-white" href={`/orgs/${organizationId}/keys`}>
              API Keys
            </Link>
          </nav>
        </header>
        {children}
      </div>
    </main>
  );
}
