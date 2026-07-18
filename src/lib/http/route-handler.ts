/**
 * Wraps route handlers so they all share the same error translation rules.
 * Called by: every API route in `src/app/api`.
 * Calls: the route callback and `toErrorResponse()`.
 * Junior engineers often get this wrong by duplicating try/catch blocks in every route and letting one endpoint drift from the others.
 */
import type { NextRequest } from "next/server";

import { toErrorResponse } from "./responses";

export type RouteHandler<TParams = Record<string, string>> = (
  request: NextRequest,
  context: { params: Promise<TParams> }
) => Promise<Response>;

export function withRouteHandling<TParams>(handler: RouteHandler<TParams>) {
  return async (request: NextRequest, context: { params: Promise<TParams> }) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}
