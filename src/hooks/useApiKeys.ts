"use client";

/**
 * Owns client-side reads and mutations for the API key list screen.
 * Called by: `ApiKeyListScreen` and other org-level key management components.
 * Calls: org-scoped REST endpoints through React Query.
 * Junior engineers often get this wrong by keeping mutation side effects in components and forgetting to invalidate stale key lists.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/http/client";
import type { ApiKeyListItem, CreatedApiKeyResponse } from "@/types/api";

type CreateApiKeyInput = {
  name: string;
  description?: string | null;
  scopes: string[];
  rateLimit: {
    requestsPerWindow: number;
    windowSeconds: number;
  };
  expiresAt?: string | null;
};

export function useApiKeys(organizationId: string, filters?: { search?: string; status?: "ACTIVE" | "REVOKED" }) {
  const queryString = new URLSearchParams();

  if (filters?.search) {
    queryString.set("search", filters.search);
  }

  if (filters?.status) {
    queryString.set("status", filters.status);
  }

  return useQuery({
    queryKey: ["api-keys", organizationId, filters],
    queryFn: () =>
      fetchJson<ApiKeyListItem[]>(
        `/api/orgs/${organizationId}/api-keys${queryString.toString() ? `?${queryString.toString()}` : ""}`
      )
  });
}

export function useCreateApiKey(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateApiKeyInput) =>
      fetchJson<CreatedApiKeyResponse>(`/api/orgs/${organizationId}/api-keys`, {
        method: "POST",
        body: JSON.stringify(input)
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["api-keys", organizationId] });
      await queryClient.invalidateQueries({ queryKey: ["audit-logs", organizationId] });
    }
  });
}
