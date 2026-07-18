import { describe, expect, it } from "vitest";

import { createApiKeySchema } from "@/lib/validation/apiKeySchemas";

describe("createApiKeySchema", () => {
  it("rejects invalid scope and rate limit payloads before they reach the service layer", () => {
    // Why this test exists: the server validation boundary is the last line of defense when UI or client integrations send malformed JSON.
    // Production bug caught: bad payloads bypassing the UI and creating unusable keys or pathological rate-limit records.
    expect(() =>
      createApiKeySchema.parse({
        name: "x",
        scopes: ["NOT_A_SCOPE"],
        rateLimit: {
          requestsPerWindow: 0,
          windowSeconds: -1
        }
      })
    ).toThrow();
  });
});
