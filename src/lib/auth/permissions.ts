/**
 * Centralizes org-scoped permission rules and resource ownership checks.
 * Called by: `src/services/apiKeyService.ts` and `src/services/auditLogService.ts`.
 * Calls: repository membership lookups only through service callers.
 * Junior engineers often get this wrong by scattering role checks through UI components, which makes the real security boundary impossible to review.
 */
import type { ApiKey, OrganizationMembership, OrganizationRole } from "@prisma/client";

import { AuthorizationError } from "@/lib/http/errors";
import type { AuthenticatedActor } from "@/types/auth";

export type OrganizationPermission =
  | "apiKeys:read"
  | "apiKeys:create"
  | "apiKeys:update"
  | "apiKeys:rotate"
  | "apiKeys:revoke"
  | "auditLogs:read";

const organizationRolePermissions: Record<OrganizationRole, OrganizationPermission[]> = {
  OWNER: ["apiKeys:read", "apiKeys:create", "apiKeys:update", "apiKeys:rotate", "apiKeys:revoke", "auditLogs:read"],
  ADMIN: ["apiKeys:read", "apiKeys:create", "apiKeys:update", "apiKeys:rotate", "apiKeys:revoke", "auditLogs:read"],
  AUDITOR: ["apiKeys:read", "auditLogs:read"],
  DEVELOPER: ["apiKeys:read", "apiKeys:create", "apiKeys:update", "apiKeys:rotate"]
};

export function assertOrganizationPermission(
  actor: AuthenticatedActor,
  membership: OrganizationMembership | null,
  permission: OrganizationPermission
) {
  if (actor.platformRole === "PLATFORM_ADMIN") {
    return;
  }

  if (!membership) {
    throw new AuthorizationError("You are not a member of this organization.");
  }

  if (!organizationRolePermissions[membership.role].includes(permission)) {
    throw new AuthorizationError("Your organization role does not allow this action.");
  }
}

export function assertCanManageKeyLifecycle(
  actor: AuthenticatedActor,
  membership: OrganizationMembership | null,
  apiKey: Pick<ApiKey, "createdById">,
  permission: Extract<OrganizationPermission, "apiKeys:update" | "apiKeys:rotate" | "apiKeys:revoke">
) {
  assertOrganizationPermission(actor, membership, permission);

  if (actor.platformRole === "PLATFORM_ADMIN" || !membership) {
    return;
  }

  if (membership.role === "OWNER" || membership.role === "ADMIN") {
    return;
  }

  // Developers may manage only the keys they created; otherwise they could rotate production credentials they do not own.
  if (membership.role === "DEVELOPER" && apiKey.createdById === actor.userId) {
    return;
  }

  // ⚠️ SENIOR NOTE: Ownership-sensitive rules belong here, not in the UI, because browser-only checks are trivial to bypass.
  throw new AuthorizationError("Developers may only manage API keys they created.");
}
