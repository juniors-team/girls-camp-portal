/**
 * Seed: 1 admin + 6 squads + 48 slots + 1 active period + 48 test girls.
 *
 * Login codes: AMBER-01 .. AMBER-08, CORAL-01 .. SAND-08 (squad code only, no PIN)
 */

import bcrypt from "bcryptjs";
import { SQUAD_CONFIGS, SLOTS_PER_SQUAD } from "../src/lib/types";
import { prisma } from "../src/lib/prisma";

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

  // 3. CampPeriod for local testing — dates relative to "today" so the
  // period is always currently in range. There's no isActive flag anymore;
  // a period is "active" purely because today falls inside [startDate, endDate].
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const startDate = today;
  const endDate = new Date(today);
  endDate.setUTCDate(endDate.getUTCDate() + 10);

  const period = await prisma.campPeriod.create({
    data: {
      name: "Local test period",
      startDate,
      endDate,
      activeDays: JSON.stringify(["SUN", "MON", "TUE", "WED", "THU"]),
      startTime: "09:00",
      endTime: "13:00",
    },
  });
  console.log(
    `  ✓ Test period: ${period.name} (${period.startDate.toISOString().slice(0, 10)} → ${period.endDate.toISOString().slice(0, 10)}, ${period.startTime}-${period.endTime})`
  );

  // 4. Test Girls — one per slot, no PIN. Deterministic order so displayIds
  // line up with slots: AMBER-01 → 1, AMBER-02 → 2, ..., SAND-08 → 48.
  const squadOrder: string[] = SQUAD_CONFIGS.map((c) => c.name);
  const allSlots = await prisma.slot.findMany({ include: { squad: true } });
  allSlots.sort((a, b) => {
    const aIdx = squadOrder.indexOf(a.squad.name);
    const bIdx = squadOrder.indexOf(b.squad.name);
    if (aIdx !== bIdx) return aIdx - bIdx;
    return a.position - b.position;
  });
  let nextDisplayId = 1;
  for (const slot of allSlots) {
    await prisma.girl.create({
      data: {
        displayId: nextDisplayId++,
        slotId: slot.id,
        periodId: period.id,
        firstName: `Test${slot.squad.name}${slot.position}`,
        lastName: "Founder",
        age: 8 + (slot.position % 6),
        brand: { create: {} },
      },
    });
  }
  console.log(`  ✓ ${allSlots.length} test girls created`);

  // 4b. PeriodSquad rows — link each seeded squad into this period with
  // a placeholder squad lead. Admin can edit the lead via /admin/periods/[id]/edit.
  const allSquads = await prisma.squad.findMany();
  const SAMPLE_LEADS: Record<string, string> = {
    Amber: "Maya",
    Coral: "Hala",
    Rose: "Reem",
    Sky: "Dana",
    Mint: "Lina",
    Sand: "Noor",
  };
  for (const squad of allSquads) {
    await prisma.periodSquad.create({
      data: {
        periodId: period.id,
        squadId: squad.id,
        leadName: SAMPLE_LEADS[squad.name] ?? null,
      },
    });
  }
  console.log(`  ✓ ${allSquads.length} PeriodSquad links created (with placeholder leads)`);

  // 5. Print the assigned displayIds so we know which girl is which.
  const seededGirls = await prisma.girl.findMany({
    include: { slot: true },
    orderBy: { displayId: "asc" },
  });
  console.log("");
  console.log("Test logins (login with the ID number, no PIN):");
  console.log("  displayId | memberCode | firstName");
  console.log("  ----------+------------+-----------------");
  for (const g of seededGirls) {
    console.log(
      `  ${String(g.displayId).padStart(9)} | ${g.slot.memberCode.padEnd(10)} | ${g.firstName}`
    );
  }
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
