/**
 * Clears the current session cookie.
 * Called by: future logout UI or manual POST requests.
 * Calls: `clearSessionCookie()`.
 * Junior engineers often get this wrong by clearing client state only and leaving the server-issued cookie active.
 */
import { NextResponse } from "next/server";

import { clearSessionCookie } from "@/lib/auth/session";
import { withRouteHandling } from "@/lib/http/route-handler";

export const POST = withRouteHandling(async () => {
  const response = NextResponse.json({ data: { success: true } });
  clearSessionCookie(response);
  return response;
});
