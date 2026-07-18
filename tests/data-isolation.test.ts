import { describe, expect, it, vi } from "vitest";

import { apiKeyRepository } from "@/repositories/apiKeyRepository";

describe("apiKeyRepository.findById", () => {
  it("binds both key id and organization id so one tenant cannot read another tenant's key", async () => {
    // Why this test exists: a missing org filter on credential reads is a direct tenant data leak.
    // Production bug caught: lookups by global key id accidentally exposing a different organization's key metadata.
    const findFirst = vi.fn().mockResolvedValue(null);
    const fakeDb = {
      apiKey: {
        findFirst
      }
    };

    await apiKeyRepository.findById(fakeDb as never, "org_1", "key_1");

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "key_1",
          organizationId: "org_1"
        }
      })
    );
  });
});
