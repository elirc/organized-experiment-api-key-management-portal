/**
 * Generates and hashes API key material so the database never stores plaintext secrets.
 * Called by: `src/services/apiKeyService.ts` and `prisma/seed.ts`.
 * Calls: Node `crypto`.
 * Junior engineers often get this wrong by storing raw secrets directly in the database or logging them during debugging.
 */
import { createHash, randomBytes } from "node:crypto";

const API_KEY_PREFIX = "kr_live";

export type GeneratedApiKeyMaterial = {
  plaintextSecret: string;
  prefix: string;
  secretHash: string;
  preview: string;
};

export function hashApiKeySecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

export function generateApiKeyMaterial(): GeneratedApiKeyMaterial {
  const token = randomBytes(24).toString("base64url");
  const plaintextSecret = `${API_KEY_PREFIX}_${token}`;
  const prefix = plaintextSecret.slice(0, 12);

  return {
    plaintextSecret,
    prefix,
    secretHash: hashApiKeySecret(plaintextSecret),
    preview: `${prefix}...${plaintextSecret.slice(-4)}`
  };
}
