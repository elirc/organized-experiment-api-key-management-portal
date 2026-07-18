/**
 * Creates a signed demo session after validating the requested user and organization membership.
 * Called by: `src/components/api-keys/LoginForm.tsx`.
 * Calls: auth validation, `sessionService.login()`, and `writeSessionCookie()`.
 * Junior engineers often get this wrong by setting a session cookie before confirming org membership, which grants access broader than intended.
 */
import { NextRequest, NextResponse } from "next/server";

import { withRouteHandling } from "@/lib/http/route-handler";
import { writeSessionCookie } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/authSchemas";
import { sessionService } from "@/services/sessionService";

export const POST = withRouteHandling(async (request: NextRequest) => {
  const input = loginSchema.parse(await request.json());
  const session = await sessionService.login(input);
  const response = NextResponse.json({ data: session });

  // ⚠️ SENIOR NOTE: The cookie is written only after validation and membership checks succeed; never mint sessions speculatively.
  writeSessionCookie(response, {
    userId: session.user.id,
    activeOrganizationId: session.organization.id,
    issuedAt: Date.now()
  });

  return response;
});
