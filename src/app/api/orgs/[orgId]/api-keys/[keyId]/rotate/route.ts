/**
 * Rotates the secret material for one API key.
 * Called by: `useRotateApiKey()`.
 * Calls: auth middleware, validation, and `apiKeyService.rotateApiKey()`.
 * Junior engineers often get this wrong by updating the secret without recording the previous prefix and actor for incident response.
 */
import { NextRequest } from "next/server";

import { withAuth } from "@/lib/auth/withAuth";
import { jsonOk } from "@/lib/http/responses";
import { rotateApiKeySchema } from "@/lib/validation/apiKeySchemas";
import { apiKeyService } from "@/services/apiKeyService";

export const POST = withAuth<{ orgId: string; keyId: string }>(async (request: NextRequest, { params, actor }) => {
  const { orgId, keyId } = await params;
  const input = rotateApiKeySchema.parse(await request.json());
  // ⚠️ SENIOR NOTE: Rotation stays on its own endpoint because credential replacement is a security event, not a generic field update.
  const rotated = await apiKeyService.rotateApiKey(actor, orgId, keyId, input.reason);

  return jsonOk(rotated);
});
