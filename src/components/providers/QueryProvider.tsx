"use client";

/**
 * Hosts the shared React Query client for the app router tree.
 * Called by: `src/app/layout.tsx`.
 * Calls: React Query provider primitives.
 * Junior engineers often get this wrong by creating a new QueryClient on every render and accidentally defeating caching.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: false
          }
        }
      })
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
