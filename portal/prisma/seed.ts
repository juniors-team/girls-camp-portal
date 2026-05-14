/**
 * Seed: 1 admin + 6 squads + 48 slots + 1 active period + 48 test girls.
 *
 * Login codes: AMBER-01 .. AMBER-08, CORAL-01 .. SAND-08 (squad code only, no PIN)
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SQUAD_CONFIGS, SLOTS_PER_SQUAD } from "../src/lib/types";

const prisma = new PrismaClient();

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

async function main() {
  console.log("Wiping existing data (dev seed)...");
  await prisma.promptHistory.deleteMany();
  await prisma.dayProgress.deleteMany();
  await prisma.artifact.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.girl.deleteMany();
  await prisma.campPeriod.deleteMany();
  await prisma.slot.deleteMany();
  await prisma.squad.deleteMany();
  await prisma.admin.deleteMany();

  // 1. Admin (admin still uses password — kept for staff)
  const adminPasswordHash = await bcrypt.hash(
    process.env.ADMIN_PASSWORD_DEFAULT || "ChangeMe123!",
    10
  );
  await prisma.admin.create({
    data: {
      email: process.env.ADMIN_EMAIL || "admin@coded.kw",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });
  console.log("  ✓ 1 admin created");

  // 2. Squads + Slots (permanent)
  const squads = [];
  for (const config of SQUAD_CONFIGS) {
    const squad = await prisma.squad.create({
      data: { name: config.name, color: config.color },
    });
    squads.push(squad);

    for (let position = 1; position <= SLOTS_PER_SQUAD; position++) {
      const memberCode = `${config.name.toUpperCase()}-${pad2(position)}`;
      await prisma.slot.create({
        data: { squadId: squad.id, position, memberCode },
      });
    }
  }
  console.log(`  ✓ ${squads.length} squads × ${SLOTS_PER_SQUAD} slots = ${squads.length * SLOTS_PER_SQUAD} slots created`);

  // 3. Active CampPeriod
  const period = await prisma.campPeriod.create({
    data: {
      name: "Summer 2026 — Period 1",
      startDate: new Date("2026-07-05T00:00:00Z"),
      isActive: true,
    },
  });
  console.log(`  ✓ Active period: ${period.name}`);

  // 4. Test Girls — one per slot, no PIN
  const allSlots = await prisma.slot.findMany({ include: { squad: true } });
  for (const slot of allSlots) {
    await prisma.girl.create({
      data: {
        slotId: slot.id,
        periodId: period.id,
        firstName: `Test${slot.squad.name}${slot.position}`,
        age: 8 + (slot.position % 6),
        brand: { create: {} },
      },
    });
  }
  console.log(`  ✓ ${allSlots.length} test girls created`);

  console.log("");
  console.log("Done. Login with just a squad code:");
  console.log("  Code: AMBER-01");
  console.log("");
  console.log(`  Admin email:    ${process.env.ADMIN_EMAIL || "admin@coded.kw"}`);
  console.log(`  Admin password: ${process.env.ADMIN_PASSWORD_DEFAULT || "ChangeMe123!"}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
