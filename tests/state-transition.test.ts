import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/lib/http/errors";

const mockFindMembershipForUser = vi.fn();
const mockFindById = vi.fn();

vi.mock("@/repositories/organizationRepository", () => ({
  organizationRepository: {
    findMembershipForUser: mockFindMembershipForUser
  }
}));

vi.mock("@/repositories/apiKeyRepository", () => ({
  apiKeyRepository: {
    findById: mockFindById
  }
}));

describe("apiKeyService.revokeApiKey", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("rejects revoking a key that is already revoked", async () => {
    // Why this test exists: lifecycle endpoints need explicit transition guards, not silent no-ops, so operators know when the system state already changed.
    // Production bug caught: a second revoke request reporting success and hiding the fact that another actor changed the key earlier.
    mockFindMembershipForUser.mockResolvedValue({
      organizationId: "org_1",
      userId: "user_1",
      role: "ADMIN"
    });
    mockFindById.mockResolvedValue({
      id: "key_1",
      organizationId: "org_1",
      status: "REVOKED",
      createdById: "user_1",
      name: "Already Revoked"
    });

    const { apiKeyService } = await import("@/services/apiKeyService");

    await expect(
      apiKeyService.revokeApiKey(
        {
          userId: "user_1",
          email: "admin@example.com",
          name: "Admin",
          platformRole: "USER",
          activeOrganizationId: "org_1"
        },
        "org_1",
        "key_1",
        "Operator tried to revoke twice."
      )
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
