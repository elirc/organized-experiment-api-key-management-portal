/**
 * Returns one API key or applies a config update / revoke transition.
 * Called by: `useApiKeyDetail()` and `useUpdateApiKey()`.
 * Calls: auth middleware, validation, and `apiKeyService`.
 * Junior engineers often get this wrong by folding revoke into a generic update without a distinct validation branch or transition guard.
 */
import { NextRequest } from "next/server";

import { withAuth } from "@/lib/auth/withAuth";
import { jsonOk } from "@/lib/http/responses";
import { updateApiKeySchema } from "@/lib/validation/apiKeySchemas";
import { apiKeyService } from "@/services/apiKeyService";

export const GET = withAuth<{ orgId: string; keyId: string }>(async (_request, { params, actor }) => {
  const { orgId, keyId } = await params;
  const apiKey = await apiKeyService.getApiKey(actor, orgId, keyId);
  return jsonOk(apiKey);
});

export const PATCH = withAuth<{ orgId: string; keyId: string }>(async (request: NextRequest, { params, actor }) => {
  const { orgId, keyId } = await params;
  const input = updateApiKeySchema.parse(await request.json());

  // ⚠️ SENIOR NOTE: Distinguishing revoke from update at the route boundary keeps the downstream service logic explicit and auditable.
  if (input.action === "revoke") {
    const revoked = await apiKeyService.revokeApiKey(actor, orgId, keyId, input.reason);
    return jsonOk(revoked);
  }

  const updated = await apiKeyService.updateApiKey(actor, orgId, keyId, input);
  return jsonOk(updated);
});
