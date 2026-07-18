/**
 * Owns all database access for API keys and rotation history.
 * Called by: `src/services/apiKeyService.ts`.
 * Calls: Prisma API key and rotation queries.
 * Junior engineers often get this wrong by querying API keys by `id` alone and accidentally enabling cross-tenant reads.
 */
import type { ApiScope } from "@prisma/client";

import type { DatabaseClient } from "@/lib/db/types";

type CreateApiKeyInput = {
  organizationId: string;
  name: string;
  description?: string | null;
  prefix: string;
  secretHash: string;
  scopes: ApiScope[];
  requestsPerWindow: number;
  windowSeconds: number;
  expiresAt?: Date | null;
  createdById: string;
  updatedById: string;
};

type UpdateApiKeyInput = {
  organizationId: string;
  keyId: string;
  name?: string;
  description?: string | null;
  scopes?: ApiScope[];
  requestsPerWindow?: number;
  windowSeconds?: number;
  expiresAt?: Date | null;
  updatedById: string;
};

type RotateApiKeyInput = {
  organizationId: string;
  keyId: string;
  nextPrefix: string;
  nextSecretHash: string;
  previousPrefix: string;
  previousSecretHash: string;
  rotatedById: string;
  reason?: string;
};

export const apiKeyRepository = {
  listByOrganization(db: DatabaseClient, organizationId: string, filters: { status?: "ACTIVE" | "REVOKED"; search?: string }) {
    return db.apiKey.findMany({
      // Multi-tenant boundary: every API key list query is scoped by organizationId so one org never sees another org's credentials.
      where: {
        organizationId,
        status: filters.status,
        ...(filters.search
          ? {
              OR: [
                { name: { contains: filters.search, mode: "insensitive" } },
                { prefix: { contains: filters.search, mode: "insensitive" } }
              ]
            }
          : {})
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: {
        updatedAt: "desc"
      }
    });
  },

  findById(db: DatabaseClient, organizationId: string, keyId: string) {
    return db.apiKey.findFirst({
      // Multi-tenant boundary: key lookups bind both `id` and `organizationId` to prevent cross-org enumeration.
      // ⚠️ SENIOR NOTE: Global ids feel safe, but they are not a tenant boundary; always bind the tenant key again at query time.
      where: {
        id: keyId,
        organizationId
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        rotations: {
          take: 5,
          orderBy: { createdAt: "desc" },
          include: {
            rotatedBy: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      }
    });
  },

  countActiveByOrganization(db: DatabaseClient, organizationId: string) {
    return db.apiKey.count({
      where: {
        organizationId,
        status: "ACTIVE"
      }
    });
  },

  create(db: DatabaseClient, input: CreateApiKeyInput) {
    return db.apiKey.create({
      data: input,
      include: {
        createdBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });
  },

  updateConfiguration(db: DatabaseClient, input: UpdateApiKeyInput) {
    return db.apiKey.update({
      // Multi-tenant boundary: configuration updates use the `(id, organizationId)` unique selector so writes stay inside the tenant.
      where: {
        id_organizationId: {
          id: input.keyId,
          organizationId: input.organizationId
        }
      },
      data: {
        name: input.name,
        description: input.description,
        scopes: input.scopes,
        requestsPerWindow: input.requestsPerWindow,
        windowSeconds: input.windowSeconds,
        expiresAt: input.expiresAt,
        updatedById: input.updatedById
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });
  },

  revoke(db: DatabaseClient, input: { organizationId: string; keyId: string; updatedById: string }) {
    return db.apiKey.updateMany({
      // Multi-tenant boundary: even write paths bind the org to avoid mutating a key from the wrong tenant.
      where: {
        id: input.keyId,
        organizationId: input.organizationId,
        status: "ACTIVE"
      },
      data: {
        status: "REVOKED",
        updatedById: input.updatedById
      }
    });
  },

  rotate(db: DatabaseClient, input: RotateApiKeyInput) {
    return db.apiKey.update({
      // Multi-tenant boundary: rotation writes also bind `(id, organizationId)` so a valid key id from another org cannot be mutated.
      // ⚠️ SENIOR NOTE: Rotation stores the previous hash and prefix in the same write so incident responders can reconstruct key history later.
      where: {
        id_organizationId: {
          id: input.keyId,
          organizationId: input.organizationId
        }
      },
      data: {
        prefix: input.nextPrefix,
        secretHash: input.nextSecretHash,
        lastRotatedAt: new Date(),
        updatedById: input.rotatedById,
        rotations: {
          create: {
            rotatedById: input.rotatedById,
            previousPrefix: input.previousPrefix,
            previousSecretHash: input.previousSecretHash,
            reason: input.reason
          }
        }
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });
  }
};
