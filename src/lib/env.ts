/**
 * Validates environment variables for the app at process start.
 * Called by: session, database, and UI metadata helpers across `src/lib`.
 * Calls: Zod schema parsing only.
 * Junior engineers often get this wrong by reading `process.env` ad hoc in many files, which hides misconfiguration until runtime.
 */
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(32, "Use a long random session secret."),
  NEXT_PUBLIC_APP_NAME: z.string().default("Keyrail")
});

export const env = envSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  SESSION_SECRET: process.env.SESSION_SECRET,
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? "Keyrail"
});
