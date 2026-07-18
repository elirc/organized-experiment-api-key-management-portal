/**
 * Lists audit history for one organization.
 * Called by: `useAuditLogs()`.
 * Calls: auth middleware and `auditLogService`.
 * Junior engineers often get this wrong by assuming every logged-in user should see audit history, even when their role is read-only for other resources.
 */
import { withAuth } from "@/lib/auth/withAuth";
import { jsonOk } from "@/lib/http/responses";
import { auditLogService } from "@/services/auditLogService";

export const GET = withAuth<{ orgId: string }>(async (_request, { params, actor }) => {
  const { orgId } = await params;
  // ⚠️ SENIOR NOTE: Keeping audit reads behind their own service helps prevent accidental widening of access when key-read permissions evolve later.
  const logs = await auditLogService.listAuditLogs(actor, orgId);
  return jsonOk(logs);
});
