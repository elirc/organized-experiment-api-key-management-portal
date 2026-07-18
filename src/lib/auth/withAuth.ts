/**
 * Resolves the authenticated actor before protected route handlers run.
 * Called by: protected API route files in `src/app/api`.
 * Calls: `resolveActorFromRequest()` and the shared route error handler.
 * Junior engineers often get this wrong by reading the session directly in each route and creating inconsistent auth behavior across endpoints.
 */
import type { NextRequest } from "next/server";

import type { AuthenticatedActor } from "@/types/auth";

import { withRouteHandling } from "@/lib/http/route-handler";
import { resolveActorFromRequest } from "./session";

export type AuthenticatedRouteContext<TParams = Record<string, string>> = {
  params: Promise<TParams>;
  actor: AuthenticatedActor;
};

export function withAuth<TParams>(
  handler: (request: NextRequest, context: AuthenticatedRouteContext<TParams>) => Promise<Response>
) {
  return withRouteHandling<TParams>(async (request, context) => {
    // ⚠️ SENIOR NOTE: Keep auth resolution in shared middleware so every protected route gets the same failure semantics and session verification rules.
    const actor = await resolveActorFromRequest(request);
    return handler(request, {
      ...context,
      actor
    });
  });
}
