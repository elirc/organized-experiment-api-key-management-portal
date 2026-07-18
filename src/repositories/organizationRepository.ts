/**
 * Owns organization and membership reads for tenant-aware access checks.
 * Called by: `src/services/sessionService.ts`, `src/services/apiKeyService.ts`, and `src/services/auditLogService.ts`.
 * Calls: Prisma organization and membership queries.
 * Junior engineers often get this wrong by checking org membership in one route but forgetting the same check in another path.
 */
import type { DatabaseClient } from "@/lib/db/types";

export const organizationRepository = {
  findBySlug(db: DatabaseClient, slug: string) {
    return db.organization.findUnique({
      where: { slug }
    });
  },

  findById(db: DatabaseClient, organizationId: string) {
    return db.organization.findUnique({
      where: { id: organizationId }
    });
  },

  findMembershipForUser(db: DatabaseClient, organizationId: string, userId: string) {
    return db.organizationMembership.findUnique({
      // Multi-tenant boundary: a membership lookup must bind both org and user to prove access to this tenant.
      // ⚠️ SENIOR NOTE: Checking membership by `userId` alone would let a valid user session pivot into another org's routes.
      where: {
        organizationId_userId: {
          organizationId,
          userId
        }
      },
      include: {
        organization: true
      }
    });
  },

  listOrganizationsForUser(db: DatabaseClient, userId: string) {
    return db.organizationMembership.findMany({
      where: { userId },
      include: {
        organization: true
      },
      orderBy: {
        organization: {
          name: "asc"
        }
      }
    });
  }
};
