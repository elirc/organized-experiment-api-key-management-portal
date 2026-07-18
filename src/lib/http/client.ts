/**
 * Wraps browser-side fetch calls so hooks receive a consistent response shape.
 * Called by: React Query hooks in `src/hooks`.
 * Calls: browser `fetch`.
 * Junior engineers often get this wrong by letting every hook parse errors differently, which makes UI behavior inconsistent and hard to debug.
 */
import type { ApiErrorPayload, ApiResponse } from "@/types/api";

export async function fetchJson<T>(input: RequestInfo | URL, init?: RequestInit) {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    cache: "no-store"
  });

  const payload = (await response.json()) as ApiResponse<T> | ApiErrorPayload;

  if (!response.ok) {
    const message = "error" in payload ? payload.error.message : "Request failed.";
    throw new Error(message);
  }

  return (payload as ApiResponse<T>).data;
}
