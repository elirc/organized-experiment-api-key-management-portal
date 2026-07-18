/**
 * Handles login and session bootstrap for the portal.
 * Called by: `src/app/api/auth/login/route.ts`.
 * Calls: user and organization repositories plus audit logging.
 * Junior engineers often get this wrong by treating login as a pure cookie write and forgetting to verify the user actually belongs to the chosen organization.
 */
import type { OrganizationMembership } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import { AuthenticationError, NotFoundError } from "@/lib/http/errors";
import { auditLogRepository } from "@/repositories/auditLogRepository";
import { organizationRepository } from "@/repositories/organizationRepository";
import { userRepository } from "@/repositories/userRepository";

type LoginInput = {
  email: string;
  organizationSlug: string;
};

type LoginResult = {
  user: {
    id: string;
    email: string;
    name: string;
  };
  organization: {
    id: string;
    slug: string;
    name: string;
  };
  membership: OrganizationMembership["role"];
};

export const sessionService = {
  async login(input: LoginInput): Promise<LoginResult> {
    const user = await userRepository.findByEmail(prisma, input.email);

    if (!user) {
      throw new AuthenticationError("Unknown email for demo login.");
    }

    const organization = await organizationRepository.findBySlug(prisma, input.organizationSlug);

    if (!organization) {
      throw new NotFoundError("Organization not found.");
    }

    const membership = await organizationRepository.findMembershipForUser(prisma, organization.id, user.id);

    if (!membership) {
      throw new AuthenticationError("That user does not belong to the requested organization.");
    }

    // ⚠️ SENIOR NOTE: Membership is checked before the session is issued so a valid user account cannot bootstrap an org they do not belong to.
    await auditLogRepository.create(prisma, {
      organizationId: organization.id,
      actorUserId: user.id,
      action: "LOGIN_SUCCEEDED",
      targetType: "session",
      targetId: user.id,
      summary: `${user.email} signed into ${organization.slug}.`
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name
      },
      organization: {
        id: organization.id,
        slug: organization.slug,
        name: organization.name
      },
      membership: membership.role
    };
  },

  async getOrganizationsForUser(userId: string) {
    return organizationRepository.listOrganizationsForUser(prisma, userId);
  }
};
