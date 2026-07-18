/**
 * Defines the validation boundary for API key CRUD and rotation endpoints.
 * Called by: API key route handlers before control enters the service layer.
 * Calls: Zod schema parsing.
 * Junior engineers often get this wrong by validating only the UI form and leaving the server open to malformed or dangerous inputs.
 */
import { ApiScope } from "@prisma/client";
import { z } from "zod";

const dateInputSchema = z
  .string()
  .trim()
  // ⚠️ SENIOR NOTE: Date parsing belongs in the server schema so browser-specific date widget output cannot silently create bad expiry records.
  .refine((value) => value === "" || !Number.isNaN(Date.parse(value)), "Must be a valid date-time.")
  .transform((value) => (value === "" ? null : new Date(value).toISOString()));

const rateLimitSchema = z.object({
  requestsPerWindow: z.number().int().min(1).max(100_000),
  windowSeconds: z.number().int().min(1).max(86_400)
});

export const listApiKeysQuerySchema = z.object({
  status: z.enum(["ACTIVE", "REVOKED"]).optional(),
  search: z.string().trim().max(80).optional()
});

export const createApiKeySchema = z.object({
  name: z.string().trim().min(3).max(80),
  description: z.string().trim().max(240).optional().nullable(),
  scopes: z.array(z.nativeEnum(ApiScope)).min(1).max(8),
  rateLimit: rateLimitSchema,
  expiresAt: dateInputSchema.optional()
});

export const updateApiKeySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update"),
    name: z.string().trim().min(3).max(80).optional(),
    description: z.string().trim().max(240).optional().nullable(),
    scopes: z.array(z.nativeEnum(ApiScope)).min(1).max(8).optional(),
    rateLimit: rateLimitSchema.optional(),
    expiresAt: dateInputSchema.optional()
  }),
  // ⚠️ SENIOR NOTE: Revoke gets its own schema branch because state transitions should be explicit, not hidden inside a generic PATCH shape.
  z.object({
    action: z.literal("revoke"),
    reason: z.string().trim().min(10).max(240)
  })
]);

export const rotateApiKeySchema = z.object({
  reason: z.string().trim().min(10).max(240).optional()
});
