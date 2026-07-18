/**
 * Returns the authenticated actor plus accessible organizations for navigation.
 * Called by: `src/hooks/useSession.ts`.
 * Calls: `withAuth()` and `sessionService.getOrganizationsForUser()`.
 * Junior engineers often get this wrong by overloading the session cookie with org metadata instead of resolving fresh server-side context.
 */
import { withAuth } from "@/lib/auth/withAuth";
import { jsonOk } from "@/lib/http/responses";
import { sessionService } from "@/services/sessionService";

export const GET = withAuth(async (_request, { actor }) => {
  const organizations = await sessionService.getOrganizationsForUser(actor.userId);

  // ⚠️ SENIOR NOTE: `/api/me` resolves org visibility on the server, which avoids trusting stale organization lists from the browser session.
  return jsonOk({
    actor,
    organizations: organizations.map((membership) => ({
      id: membership.organization.id,
      slug: membership.organization.slug,
      name: membership.organization.name,
      role: membership.role
    }))
  });
});
