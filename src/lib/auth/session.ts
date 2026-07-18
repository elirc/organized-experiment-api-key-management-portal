/**
 * Signs, verifies, and resolves the current session into an authenticated actor.
 * Called by: `src/services/sessionService.ts`, `src/lib/auth/withAuth.ts`, and `src/app/api/auth/logout/route.ts`.
 * Calls: Node `crypto`, `userRepository`, and environment configuration.
 * Junior engineers often get this wrong by trusting unsigned cookies or packing mutable authorization data directly into the browser session.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import type { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/env";
import { AuthenticationError } from "@/lib/http/errors";
import { prisma } from "@/lib/db/prisma";
import { userRepository } from "@/repositories/userRepository";
import type { AuthenticatedActor, SessionPayload } from "@/types/auth";

export const SESSION_COOKIE_NAME = "keyrail_session";

function signSessionPayload(value: string) {
  return createHmac("sha256", env.SESSION_SECRET).update(value).digest("base64url");
}

function encodePayload(payload: SessionPayload) {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function decodePayload(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as SessionPayload;
}

export function createSignedSessionValue(payload: SessionPayload) {
  const encoded = encodePayload(payload);
  const signature = signSessionPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySignedSessionValue(cookieValue: string) {
  const [encoded, signature] = cookieValue.split(".");

  if (!encoded || !signature) {
    throw new AuthenticationError("Session cookie format is invalid.");
  }

  const expectedSignature = signSessionPayload(encoded);
  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== actualBuffer.length || !timingSafeEqual(expectedBuffer, actualBuffer)) {
    throw new AuthenticationError("Session signature is invalid.");
  }

  return decodePayload(encoded);
}

export async function resolveActorFromRequest(request: NextRequest): Promise<AuthenticatedActor> {
  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!cookie) {
    throw new AuthenticationError();
  }

  const payload = verifySignedSessionValue(cookie);
  const user = await userRepository.findById(prisma, payload.userId);

  if (!user) {
    throw new AuthenticationError("The session user no longer exists.");
  }

  // ⚠️ SENIOR NOTE: We reload the user from the database here so platform-role changes take effect immediately instead of waiting for cookie expiry.
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    platformRole: user.platformRole,
    activeOrganizationId: payload.activeOrganizationId
  };
}

export function writeSessionCookie(response: NextResponse, payload: SessionPayload) {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: createSignedSessionValue(payload),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}
