/**
 * Lists or creates API keys for one organization.
 * Called by: `useApiKeys()` and `useCreateApiKey()`.
 * Calls: auth middleware, request validation, and `apiKeyService`.
 * Junior engineers often get this wrong by validating only POST bodies and forgetting that GET query params are part of the public input boundary too.
 */
import { NextRequest } from "next/server";

import { withAuth } from "@/lib/auth/withAuth";
import { jsonCreated, jsonOk } from "@/lib/http/responses";
import { createApiKeySchema, listApiKeysQuerySchema } from "@/lib/validation/apiKeySchemas";
import { apiKeyService } from "@/services/apiKeyService";

export const GET = withAuth<{ orgId: string }>(async (request: NextRequest, { params, actor }) => {
  const { orgId } = await params;
  const filters = listApiKeysQuerySchema.parse({
    status: request.nextUrl.searchParams.get("status") ?? undefined,
    search: request.nextUrl.searchParams.get("search") ?? undefined
  });

  // ⚠️ SENIOR NOTE: Query validation belongs here because URL params are an external API surface just as much as JSON bodies are.
  const apiKeys = await apiKeyService.listApiKeys(actor, orgId, filters);
  return jsonOk(apiKeys);
});

export const POST = withAuth<{ orgId: string }>(async (request: NextRequest, { params, actor }) => {
  const { orgId } = await params;
  const input = createApiKeySchema.parse(await request.json());
  const created = await apiKeyService.createApiKey(actor, orgId, input);

  return jsonCreated(created);
});
