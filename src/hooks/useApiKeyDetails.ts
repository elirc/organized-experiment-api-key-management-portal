"use client";

/**
 * Owns client-side reads and mutations for one API key detail page.
 * Called by: `KeyDetailScreen`.
 * Calls: detail, update, revoke, and rotate endpoints for one organization-scoped key.
 * Junior engineers often get this wrong by firing several ad hoc fetches that race with each other and leave the detail view stale after a mutation.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/http/client";
import type { ApiKeyDetail, RotateApiKeyResponse } from "@/types/api";

type UpdateApiKeyInput = {
  action: "update";
  name?: string;
  description?: string | null;
  scopes?: string[];
  rateLimit?: {
    requestsPerWindow: number;
    windowSeconds: number;
  };
  expiresAt?: string | null;
};

type RevokeApiKeyInput = {
  action: "revoke";
  reason: string;
};

export function useApiKeyDetail(organizationId: string, keyId: string) {
  return useQuery({
    queryKey: ["api-key", organizationId, keyId],
    queryFn: () => fetchJson<ApiKeyDetail>(`/api/orgs/${organizationId}/api-keys/${keyId}`)
  });
}

export function useUpdateApiKey(organizationId: string, keyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateApiKeyInput | RevokeApiKeyInput) =>
      fetchJson<{ success?: true } | ApiKeyDetail>(`/api/orgs/${organizationId}/api-keys/${keyId}`, {
        method: "PATCH",
        body: JSON.stringify(input)
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["api-key", organizationId, keyId] });
      await queryClient.invalidateQueries({ queryKey: ["api-keys", organizationId] });
      await queryClient.invalidateQueries({ queryKey: ["audit-logs", organizationId] });
    }
  });
}

export function useRotateApiKey(organizationId: string, keyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reason?: string) =>
      fetchJson<RotateApiKeyResponse>(`/api/orgs/${organizationId}/api-keys/${keyId}/rotate`, {
        method: "POST",
        body: JSON.stringify({ reason })
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["api-key", organizationId, keyId] });
      await queryClient.invalidateQueries({ queryKey: ["api-keys", organizationId] });
      await queryClient.invalidateQueries({ queryKey: ["audit-logs", organizationId] });
    }
  });
}
