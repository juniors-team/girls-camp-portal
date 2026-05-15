"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPeriodOverlap } from "@/lib/periods";

const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

const PALETTE_COLORS: Record<string, string> = {
  Amber: "#F5B841",
  Coral: "#FF8E72",
  Rose: "#F5A6B8",
  Sky: "#A6CEED",
  Mint: "#A6D9C0",
  Sand: "#E8D5B7",
  Mauve: "#C8A2C8",
};

const rosterEntrySchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1).nullable(),
});

const periodSchema = z.object({
  name: z.string().trim().min(2).max(80),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  activeDays: z.array(z.enum(DAY_CODES)).min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  squads: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(40),
        leadName: z.string().trim().min(1).max(80).nullable(),
        // Roster is OPTIONAL — empty list means "create the squad in the
        // period but no girls yet, admin will add them later in /edit".
        roster: z.array(rosterEntrySchema).max(20),
      })
    )
    .min(1),
});

export type CreatePeriodInput = z.infer<typeof periodSchema>;

export type CreatePeriodResult =
  | { error: string }
  | { ok: true; periodId: string };

/**
 * Create a CampPeriod with its squads, optional rosters, and squad
 * leads in one transaction. Roster being empty is fine — admins can
 * add girls later via /admin/periods/[id]/edit.
 */
export async function createPeriodAction(
  _prev: CreatePeriodResult | null,
  formData: FormData
): Promise<CreatePeriodResult> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    return { error: "Not authorized." };
  }

  const raw = formData.get("payload");
  if (typeof raw !== "string") return { error: "Missing form payload." };

  let parsed: CreatePeriodInput;
  try {
    const json = JSON.parse(raw);
    parsed = periodSchema.parse(json);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Invalid form data." };
  }

  if (parsed.startDate > parsed.endDate) {
    return { error: "Start date must be before end date." };
  }
  if (parsed.startTime >= parsed.endTime) {
    return { error: "Start time must be before end time." };
  }

  // Reject overlap with any existing period — two camps can't be running on
  // the same calendar day, by design.
  const overlap = await checkPeriodOverlap(
    prisma,
    new Date(`${parsed.startDate}T00:00:00Z`),
    new Date(`${parsed.endDate}T00:00:00Z`)
  );
  if (overlap.overlaps) {
    return {
      error: `Dates overlap with "${overlap.conflictingName}". Pick a range that doesn't collide.`,
    };
  }

  let createdPeriodId: string | null = null;

  await prisma.$transaction(async (tx) => {
    const period = await tx.campPeriod.create({
      data: {
        name: parsed.name,
        startDate: new Date(`${parsed.startDate}T00:00:00Z`),
        endDate: new Date(`${parsed.endDate}T00:00:00Z`),
        activeDays: JSON.stringify(parsed.activeDays),
        startTime: parsed.startTime,
        endTime: parsed.endTime,
      },
    });
    createdPeriodId = period.id;

    const lastGirl = await tx.girl.findFirst({
      orderBy: { displayId: "desc" },
      select: { displayId: true },
    });
    let nextDisplayId = (lastGirl?.displayId ?? 0) + 1;

    for (const squadInput of parsed.squads) {
      // Find or create Squad by name (palette colors fall back to mauve)
      let squad = await tx.squad.findUnique({
        where: { name: squadInput.name },
      });
      if (!squad) {
        const color = PALETTE_COLORS[squadInput.name] ?? "#C8A2C8";
        squad = await tx.squad.create({
          data: { name: squadInput.name, color },
        });
      }

      // Link squad into this period (squad lead lives on this row)
      await tx.periodSquad.create({
        data: {
          periodId: period.id,
          squadId: squad.id,
          leadName: squadInput.leadName,
        },
      });

      // Skip Girl creation when roster is empty — admin will add later
      if (squadInput.roster.length === 0) continue;

      const lastSlot = await tx.slot.findFirst({
        where: { squadId: squad.id },
        orderBy: { position: "desc" },
        select: { position: true },
      });
      let nextPosition = (lastSlot?.position ?? 0) + 1;

      const upperName = squad.name.toUpperCase();

      for (const entry of squadInput.roster) {
        const slot = await tx.slot.create({
          data: {
            squadId: squad.id,
            position: nextPosition,
            memberCode: `${upperName}-${String(nextPosition).padStart(2, "0")}`,
          },
        });
        nextPosition++;

        await tx.girl.create({
          data: {
            displayId: nextDisplayId,
            slotId: slot.id,
            periodId: period.id,
            firstName: entry.firstName,
            lastName: entry.lastName,
            age: 10,
            brand: { create: {} },
          },
        });
        nextDisplayId++;
      }
    }
  });

  if (!createdPeriodId) {
    return { error: "Period was not created (transaction returned no id)." };
  }

  redirect("/admin");
}
