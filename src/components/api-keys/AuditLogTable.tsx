/**
 * Shows the latest org-level audit entries.
 * Called by: org overview and key detail screens.
 * Calls: presentational formatting only.
 * Junior engineers often get this wrong by omitting actor and target context, which makes logs nearly useless during incident review.
 */
import type { AuditLogItem } from "@/types/api";

export function AuditLogTable({ logs }: { logs: AuditLogItem[] }) {
  return (
    <section className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-panel">
      <h2 className="font-serif text-2xl text-ink">Audit Log</h2>
      <div className="mt-5 space-y-4">
        {logs.map((log) => (
          <article key={log.id} className="rounded-2xl border border-ink/5 bg-mist/50 px-4 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-medium text-ink">{log.summary}</p>
              <span className="text-xs uppercase tracking-[0.25em] text-ocean/60">{log.action}</span>
            </div>
            <p className="mt-2 text-sm text-ink/70">
              Actor: {log.actor?.email ?? "System"} | Target: {log.targetType} {log.apiKey?.name ?? log.targetId}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
