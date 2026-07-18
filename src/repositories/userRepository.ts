/**
 * Owns user reads used by auth and personalization flows.
 * Called by: `src/services/sessionService.ts` and `src/lib/auth/session.ts`.
 * Calls: Prisma user queries.
 * Junior engineers often get this wrong by leaking auth concerns into route handlers and duplicating the same user lookup logic in several endpoints.
 */
import type { DatabaseClient } from "@/lib/db/types";

export const userRepository = {
  findByEmail(db: DatabaseClient, email: string) {
    return db.user.findUnique({
      // ⚠️ SENIOR NOTE: Auth entrypoints should use unique identifiers, not fuzzy email matches, or login can become nondeterministic under bad data.
      where: { email }
    });
  },

  findById(db: DatabaseClient, userId: string) {
    return db.user.findUnique({
      where: { id: userId }
    });
  }
};
