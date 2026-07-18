/**
 * Defines request validation for session-related endpoints.
 * Called by: `src/app/api/auth/login/route.ts`.
 * Calls: Zod parsing and refinement logic.
 * Junior engineers often get this wrong by trusting raw form fields and discovering malformed org slugs deep inside service code.
 */
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  organizationSlug: z
    .string()
    .min(2)
    .max(50)
    // ⚠️ SENIOR NOTE: Tight slug validation closes off weird cache-key and path-shaping bugs before the value reaches routing or lookup code.
    .regex(/^[a-z0-9-]+$/, "Organization slugs must be lowercase, alphanumeric, and dash-separated.")
});
