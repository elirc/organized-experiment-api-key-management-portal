"use client";

/**
 * Fetches the current actor and visible organizations for client-side chrome and navigation.
 * Called by: login redirects and authenticated screens when they need current user context.
 * Calls: `/api/me` through the shared HTTP client.
 * Junior engineers often get this wrong by duplicating current-user fetch logic in every component instead of caching it centrally.
 */
import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/http/client";
import type { SessionView } from "@/types/api";

export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: () => fetchJson<SessionView>("/api/me")
  });
}
