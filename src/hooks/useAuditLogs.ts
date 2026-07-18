"use client";

/**
 * Fetches the latest audit logs for an organization.
 * Called by: org overview and key detail screens.
 * Calls: `/api/orgs/[orgId]/audit-logs`.
 * Junior engineers often get this wrong by treating audit logs as an afterthought and not refreshing them after security-sensitive mutations.
 */
import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/http/client";
import type { AuditLogItem } from "@/types/api";

export function useAuditLogs(organizationId: string) {
  return useQuery({
    queryKey: ["audit-logs", organizationId],
    queryFn: () => fetchJson<AuditLogItem[]>(`/api/orgs/${organizationId}/audit-logs`)
  });
}
