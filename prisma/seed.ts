/**
 * Seeds demo organizations, users, memberships, and a starter API key.
 * Called by: `npm run db:seed`.
 * Calls: Prisma Client writes and the API key secret helpers for realistic hashed credentials.
 * Junior engineers often get this wrong by seeding plaintext secrets and accidentally teaching unsafe storage patterns.
 */
import { ApiScope, OrganizationRole, PlatformRole, PrismaClient } from "@prisma/client";

import { generateApiKeyMaterial } from "../src/lib/security/apiKeys";

const prisma = new PrismaClient();

async function main() {
  const acme = await prisma.organization.upsert({
    where: { slug: "acme" },
    update: {},
    create: {
      name: "Acme Platform",
      slug: "acme"
    }
  });

  const globex = await prisma.organization.upsert({
    where: { slug: "globex" },
    update: {},
    create: {
      name: "Globex Labs",
      slug: "globex"
    }
  });

  const [owner, admin, auditor, developer, platformAdmin] = await Promise.all([
    prisma.user.upsert({
      where: { email: "owner@acme.dev" },
      update: {},
      create: { email: "owner@acme.dev", name: "Avery Owner" }
    }),
    prisma.user.upsert({
      where: { email: "admin@acme.dev" },
      update: {},
      create: { email: "admin@acme.dev", name: "Jordan Admin" }
    }),
    prisma.user.upsert({
      where: { email: "auditor@acme.dev" },
      update: {},
      create: { email: "auditor@acme.dev", name: "Riley Auditor" }
    }),
    prisma.user.upsert({
      where: { email: "dev@acme.dev" },
      update: {},
      create: { email: "dev@acme.dev", name: "Casey Developer" }
    }),
    prisma.user.upsert({
      where: { email: "platform@keyrail.dev" },
      update: { platformRole: PlatformRole.PLATFORM_ADMIN },
      create: {
        email: "platform@keyrail.dev",
        name: "Parker Platform",
        platformRole: PlatformRole.PLATFORM_ADMIN
      }
    })
  ]);

  await prisma.organizationMembership.createMany({
    data: [
      { organizationId: acme.id, userId: owner.id, role: OrganizationRole.OWNER },
      { organizationId: acme.id, userId: admin.id, role: OrganizationRole.ADMIN },
      { organizationId: acme.id, userId: auditor.id, role: OrganizationRole.AUDITOR },
      { organizationId: acme.id, userId: developer.id, role: OrganizationRole.DEVELOPER },
      { organizationId: globex.id, userId: platformAdmin.id, role: OrganizationRole.OWNER }
    ],
    skipDuplicates: true
  });

  const starterKey = generateApiKeyMaterial();

  await prisma.apiKey.upsert({
    where: { id: "starter-key-acme-ingest" },
    update: {},
    create: {
      id: "starter-key-acme-ingest",
      organizationId: acme.id,
      name: "Acme Ingest Pipeline",
      description: "Used by the event ingestion worker.",
      prefix: starterKey.prefix,
      secretHash: starterKey.secretHash,
      scopes: [ApiScope.READ_EVENTS, ApiScope.WRITE_EVENTS],
      requestsPerWindow: 600,
      windowSeconds: 60,
      createdById: owner.id,
      updatedById: owner.id
    }
  });

  console.log("Seed complete.");
  console.log("Demo key secret (shown once in seed output):", starterKey.plaintextSecret);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
