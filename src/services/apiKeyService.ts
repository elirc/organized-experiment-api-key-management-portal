/**
 * Owns the business rules for API key lifecycle operations.
 * Called by: API routes under `src/app/api/orgs/[orgId]/api-keys`.
 * Calls: permission guards, repositories, and API key secret helpers.
 * Junior engineers often get this wrong by mixing authorization, validation, and database writes inside route handlers instead of keeping one reviewable source of truth.
 */
import type { ApiScope } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import { assertCanManageKeyLifecycle, assertOrganizationPermission } from "@/lib/auth/permissions";
import { ConflictError, NotFoundError } from "@/lib/http/errors";
import { generateApiKeyMaterial } from "@/lib/security/apiKeys";
import { apiKeyRepository } from "@/repositories/apiKeyRepository";
import { auditLogRepository } from "@/repositories/auditLogRepository";
import { organizationRepository } from "@/repositories/organizationRepository";
import type { AuthenticatedActor } from "@/types/auth";

type CreateApiKeyInput = {
  name: string;
  description?: string | null;
  scopes: ApiScope[];
  rateLimit: {
    requestsPerWindow: number;
    windowSeconds: number;
  };
  expiresAt?: string | null;
};

type UpdateApiKeyInput = {
  name?: string;
  description?: string | null;
  scopes?: ApiScope[];
  rateLimit?: {
    requestsPerWindow: number;
    windowSeconds: number;
  };
  expiresAt?: string | null;
};

function toApiKeyResponse(apiKey: Awaited<ReturnType<typeof apiKeyRepository.findById>>) {
  if (!apiKey) {
    throw new NotFoundError("API key not found.");
  }

  return {
    id: apiKey.id,
    name: apiKey.name,
    description: apiKey.description,
    prefix: apiKey.prefix,
    status: apiKey.status,
    scopes: apiKey.scopes,
    requestsPerWindow: apiKey.requestsPerWindow,
    windowSeconds: apiKey.windowSeconds,
    createdAt: apiKey.createdAt,
    updatedAt: apiKey.updatedAt,
    createdBy: apiKey.createdBy,
    expiresAt: apiKey.expiresAt,
    lastUsedAt: apiKey.lastUsedAt,
    lastRotatedAt: apiKey.lastRotatedAt,
    recentRotations: apiKey.rotations?.map((rotation) => ({
      id: rotation.id,
      createdAt: rotation.createdAt,
      reason: rotation.reason,
      previousPrefix: rotation.previousPrefix,
      rotatedBy: rotation.rotatedBy
    }))
  };
}

export const apiKeyService = {
  async listApiKeys(actor: AuthenticatedActor, organizationId: string, filters: { status?: "ACTIVE" | "REVOKED"; search?: string }) {
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId);

    assertOrganizationPermission(actor, membership, "apiKeys:read");

    const keys = await apiKeyRepository.listByOrganization(prisma, organizationId, filters);

    return keys.map((key) => ({
      id: key.id,
      name: key.name,
      description: key.description,
      prefix: key.prefix,
      status: key.status,
      scopes: key.scopes,
      requestsPerWindow: key.requestsPerWindow,
      windowSeconds: key.windowSeconds,
      createdAt: key.createdAt,
      updatedAt: key.updatedAt,
      lastUsedAt: key.lastUsedAt,
      lastRotatedAt: key.lastRotatedAt,
      createdBy: key.createdBy
    }));
  },

  async getApiKey(actor: AuthenticatedActor, organizationId: string, keyId: string) {
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId);

    assertOrganizationPermission(actor, membership, "apiKeys:read");

    const apiKey = await apiKeyRepository.findById(prisma, organizationId, keyId);

    return toApiKeyResponse(apiKey);
  },

  async createApiKey(actor: AuthenticatedActor, organizationId: string, input: CreateApiKeyInput) {
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId);

    assertOrganizationPermission(actor, membership, "apiKeys:create");

    const activeKeyCount = await apiKeyRepository.countActiveByOrganization(prisma, organizationId);

    if (activeKeyCount >= 25) {
      throw new ConflictError("This organization has reached the active API key limit.");
    }

    const material = generateApiKeyMaterial();

    const createdKey = await prisma.$transaction(async (tx) => {
      // ⚠️ SENIOR NOTE: Secret generation stays inside the service so routes never see or accidentally log hashing internals.
      const apiKey = await apiKeyRepository.create(tx, {
        organizationId,
        name: input.name,
        description: input.description,
        prefix: material.prefix,
        secretHash: material.secretHash,
        scopes: input.scopes,
        requestsPerWindow: input.rateLimit.requestsPerWindow,
        windowSeconds: input.rateLimit.windowSeconds,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        createdById: actor.userId,
        updatedById: actor.userId
      });

      await auditLogRepository.create(tx, {
        organizationId,
        actorUserId: actor.userId,
        apiKeyId: apiKey.id,
        action: "KEY_CREATED",
        targetType: "api_key",
        targetId: apiKey.id,
        summary: `Created API key ${apiKey.name}.`,
        metadata: {
          scopes: input.scopes,
          rateLimit: input.rateLimit
        }
      });

      return apiKey;
    });

    return {
      apiKey: {
        id: createdKey.id,
        name: createdKey.name,
        prefix: createdKey.prefix,
        status: createdKey.status,
        scopes: createdKey.scopes,
        requestsPerWindow: createdKey.requestsPerWindow,
        windowSeconds: createdKey.windowSeconds
      },
      secret: {
        plaintext: material.plaintextSecret,
        preview: material.preview
      }
    };
  },

  async updateApiKey(actor: AuthenticatedActor, organizationId: string, keyId: string, input: UpdateApiKeyInput) {
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId);
    const existingKey = await apiKeyRepository.findById(prisma, organizationId, keyId);

    if (!existingKey) {
      throw new NotFoundError("API key not found.");
    }

    assertCanManageKeyLifecycle(actor, membership, existingKey, "apiKeys:update");

    if (existingKey.status === "REVOKED") {
      throw new ConflictError("Revoked API keys cannot be updated.");
    }

    const updatedKey = await prisma.$transaction(async (tx) => {
      const apiKey = await apiKeyRepository.updateConfiguration(tx, {
        organizationId,
        keyId,
        name: input.name,
        description: input.description,
        scopes: input.scopes,
        requestsPerWindow: input.rateLimit?.requestsPerWindow,
        windowSeconds: input.rateLimit?.windowSeconds,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : input.expiresAt === null ? null : undefined,
        updatedById: actor.userId
      });

      await auditLogRepository.create(tx, {
        organizationId,
        actorUserId: actor.userId,
        apiKeyId: apiKey.id,
        action: "KEY_CONFIGURATION_UPDATED",
        targetType: "api_key",
        targetId: apiKey.id,
        summary: `Updated configuration for API key ${apiKey.name}.`,
        metadata: {
          name: input.name,
          scopes: input.scopes,
          rateLimit: input.rateLimit,
          expiresAt: input.expiresAt
        }
      });

      return apiKey;
    });

    return {
      id: updatedKey.id,
      name: updatedKey.name,
      description: updatedKey.description,
      prefix: updatedKey.prefix,
      status: updatedKey.status,
      scopes: updatedKey.scopes,
      requestsPerWindow: updatedKey.requestsPerWindow,
      windowSeconds: updatedKey.windowSeconds,
      expiresAt: updatedKey.expiresAt
    };
  },

  async revokeApiKey(actor: AuthenticatedActor, organizationId: string, keyId: string, reason: string) {
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId);
    const existingKey = await apiKeyRepository.findById(prisma, organizationId, keyId);

    if (!existingKey) {
      throw new NotFoundError("API key not found.");
    }

    assertCanManageKeyLifecycle(actor, membership, existingKey, "apiKeys:revoke");

    if (existingKey.status === "REVOKED") {
      throw new ConflictError("This API key has already been revoked.");
    }

    // ⚠️ SENIOR NOTE: Revocation and its audit log must commit together or responders may see a dead key without any explanation of who revoked it.
    await prisma.$transaction(async (tx) => {
      const revokedCount = await apiKeyRepository.revoke(tx, {
        organizationId,
        keyId,
        updatedById: actor.userId
      });

      if (revokedCount.count === 0) {
        throw new ConflictError("This API key was revoked by another request.");
      }

      await auditLogRepository.create(tx, {
        organizationId,
        actorUserId: actor.userId,
        apiKeyId: keyId,
        action: "KEY_REVOKED",
        targetType: "api_key",
        targetId: keyId,
        summary: `Revoked API key ${existingKey.name}.`,
        metadata: { reason }
      });
    });

    return { success: true };
  },

  async rotateApiKey(actor: AuthenticatedActor, organizationId: string, keyId: string, reason?: string) {
    const membership = await organizationRepository.findMembershipForUser(prisma, organizationId, actor.userId);
    const existingKey = await apiKeyRepository.findById(prisma, organizationId, keyId);

    if (!existingKey) {
      throw new NotFoundError("API key not found.");
    }

    assertCanManageKeyLifecycle(actor, membership, existingKey, "apiKeys:rotate");

    if (existingKey.status === "REVOKED") {
      throw new ConflictError("Revoked API keys cannot be rotated.");
    }

    const material = generateApiKeyMaterial();

    const rotatedKey = await prisma.$transaction(async (tx) => {
      // ⚠️ SENIOR NOTE: Rotation is intentionally transactional because a new secret without a matching audit entry is a forensics blind spot.
      const apiKey = await apiKeyRepository.rotate(tx, {
        organizationId,
        keyId,
        nextPrefix: material.prefix,
        nextSecretHash: material.secretHash,
        previousPrefix: existingKey.prefix,
        previousSecretHash: existingKey.secretHash,
        rotatedById: actor.userId,
        reason
      });

      await auditLogRepository.create(tx, {
        organizationId,
        actorUserId: actor.userId,
        apiKeyId: keyId,
        action: "KEY_ROTATED",
        targetType: "api_key",
        targetId: keyId,
        summary: `Rotated API key ${existingKey.name}.`,
        metadata: {
          previousPrefix: existingKey.prefix,
          nextPrefix: material.prefix,
          reason
        }
      });

      return apiKey;
    });

    return {
      apiKey: {
        id: rotatedKey.id,
        name: rotatedKey.name,
        prefix: rotatedKey.prefix,
        status: rotatedKey.status,
        lastRotatedAt: rotatedKey.lastRotatedAt
      },
      secret: {
        plaintext: material.plaintextSecret,
        preview: material.preview
      }
    };
  }
};
