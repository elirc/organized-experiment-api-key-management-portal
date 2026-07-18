/**
 * Owns audit log read access and ensures only authorized org members can inspect sensitive history.
 * Called by: `src/app/api/orgs/[orgId]/audit-logs/route.ts`.
 * Calls: membership repository, permission guard, and audit log repository.
 * Junior engineers often get this wrong by treating logs as harmless metadata when they actually reveal operational activity and key identifiers.
 */
import { prisma } from "@/lib/db/prisma";
import { assertOrganizationPermission } from "@/lib/auth/permissions";
import type { AuthenticatedActor } from "@/types/auth";
import { auditLogRepository } from "@/repositories/auditLogRepository";
import { organizationRepository } from "@/repositories/organizationRepository";

export const auditLogService = {
  async listAuditLogs(actor: AuthenticatedActor, organizationId: string) {
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId);

    // ⚠️ SENIOR NOTE: Audit logs are a privileged dataset even for read-only users; this permission gate must stay separate from generic key read access.
    assertOrganizationPermission(actor, membership, "auditLogs:read");

    return auditLogRepository.listByOrganization(prisma, organizationId);
  }
};
