/**
 * Owns audit log persistence and org-scoped reads.
 * Called by: `src/services/sessionService.ts`, `src/services/apiKeyService.ts`, and `src/services/auditLogService.ts`.
 * Calls: Prisma audit log queries.
 * Junior engineers often get this wrong by writing audit logs outside the main transaction, which can leave the system changed without an audit trail.
 */
import type { AuditAction, Prisma } from "@prisma/client";

import type { DatabaseClient } from "@/lib/db/types";

type CreateAuditLogInput = {
  organizationId: string;
  actorUserId?: string;
  apiKeyId?: string;
  action: AuditAction;
  targetType: string;
  targetId: string;
  summary: string;
  metadata?: Prisma.InputJsonValue;
};

export const auditLogRepository = {
  create(db: DatabaseClient, input: CreateAuditLogInput) {
    return db.auditLog.create({
      data: input
    });
  },

  listByOrganization(db: DatabaseClient, organizationId: string) {
    return db.auditLog.findMany({
      // Multi-tenant boundary: audit logs are highly sensitive, so every read is anchored to one organization.
      // ⚠️ SENIOR NOTE: If audit reads ever lose this org filter, an attacker gets a narrative of other tenants' operational history even without raw secrets.
      where: { organizationId },
      include: {
        actor: {
          select: { id: true, email: true, name: true }
        },
        apiKey: {
          select: { id: true, name: true, prefix: true }
        }
      },
      orderBy: {
        occurredAt: "desc"
      },
      take: 100
    });
  }
};
