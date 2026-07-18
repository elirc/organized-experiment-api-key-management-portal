import type { OrganizationRole, PlatformRole } from "@prisma/client";

export type SessionPayload = {
  userId: string;
  activeOrganizationId: string;
  issuedAt: number;
};

export type AuthenticatedActor = {
  userId: string;
  email: string;
  name: string;
  platformRole: PlatformRole;
  activeOrganizationId: string;
};

export type OrganizationAccess = {
  organizationId: string;
  organizationName: string;
  membershipRole: OrganizationRole;
};
