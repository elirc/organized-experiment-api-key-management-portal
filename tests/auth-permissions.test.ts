import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

import { AuthorizationError } from "@/lib/http/errors";

const mockResolveActorFromRequest = vi.fn();
const mockListAuditLogs = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  resolveActorFromRequest: mockResolveActorFromRequest
}));

vi.mock("@/services/auditLogService", () => ({
  auditLogService: {
    listAuditLogs: mockListAuditLogs
  }
}));

describe("audit log route authorization", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 403 when a protected endpoint rejects the caller's role", async () => {
    // Why this test exists: route-level auth failures must become a stable HTTP contract, or clients will treat permission bugs as generic 500s.
    // Production bug caught: a regression where AuthorizationError bubbles out as 500 and leaks internal stack traces.
    mockResolveActorFromRequest.mockResolvedValue({
      userId: "user_1",
      email: "auditor@example.com",
      name: "Auditor",
      platformRole: "USER",
      activeOrganizationId: "org_1"
    });
    mockListAuditLogs.mockRejectedValue(new AuthorizationError("Role cannot read audit logs."));

    const { GET } = await import("@/app/api/orgs/[orgId]/audit-logs/route");
    const request = new NextRequest("http://localhost/api/orgs/org_1/audit-logs");
    const response = await GET(request, {
      params: Promise.resolve({ orgId: "org_1" })
    });

    expect(response.status).toBe(403);
  });
});
