/**
 * Creates the shared Prisma client singleton used by repositories.
 * Called by: repository modules and test helpers that need a database client.
 * Calls: PrismaClient constructor.
 * Junior engineers often get this wrong by constructing a new client in every file and exhausting database connections in development.
 */
import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "warn", "error"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__prisma = prisma;
}
