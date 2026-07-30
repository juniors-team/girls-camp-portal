/**
 * One-off: create (or update) a single admin account without wiping the DB.
 *
 * Unlike prisma/seed.ts, this does NOT delete anything — safe to run against a
 * live database. Idempotent: re-running just refreshes the password/role.
 *
 * Usage (from portal/):
 *   npx tsx prisma/add-admin.ts <username-or-email> <password> [ADMIN|SQUAD_LEAD]
 *
 * Example:
 *   npx tsx prisma/add-admin.ts mentornakhla admin123 ADMIN
 */

import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

async function main() {
  const [rawId, password, roleArg] = process.argv.slice(2);
  if (!rawId || !password) {
    throw new Error(
      "Usage: tsx prisma/add-admin.ts <username-or-email> <password> [ADMIN|SQUAD_LEAD]"
    );
  }
  // Match the login flow: identifiers are stored lowercased.
  const email = rawId.trim().toLowerCase();
  const role = roleArg === "SQUAD_LEAD" ? "SQUAD_LEAD" : "ADMIN";
  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.admin.upsert({
    where: { email },
    update: { passwordHash, role },
    create: { email, passwordHash, role },
  });

  console.log(`✓ Admin ready: ${admin.email} (role: ${admin.role})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
