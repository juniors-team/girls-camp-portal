"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";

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

const periodSchema = z.object({
  name: z.string().trim().min(2).max(80),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  activeDays: z.array(z.enum(DAY_CODES)).min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  activate: z.boolean(),
  squads: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(40),
        roster: z.array(z.string().trim().min(1)).max(20),
      })
    )
    .min(1),
});

export type CreatePeriodInput = z.infer<typeof periodSchema>;

export type CreatePeriodResult =
  | { error: string }
  | { ok: true; periodId: string };

/**
 * Create a CampPeriod with its squads, slots, and girls in one shot.
 * Returns a result object the client form reads with useActionState.
 *
 * - If `activate=true`, deactivates all other periods first.
 * - Each squad in the input becomes a Squad row (find-or-create by name).
 * - Each roster line becomes a Girl row with auto-assigned Slot + displayId.
 *   displayId is computed as MAX(existing)+1, then increments.
 */
export async function createPeriodAction(
  _prev: CreatePeriodResult | null,
  formData: FormData
): Promise<CreatePeriodResult> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    return { error: "Not authorized." };
  }

  // Parse the JSON payload that the client form serializes into a single
  // hidden "payload" field — multi-step structures are awkward in plain
  // formData, so this lets us treat it like a typed object.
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
  if (parsed.squads.every((s) => s.roster.length === 0)) {
    return { error: "At least one squad must have a roster." };
  }

  let createdPeriodId: string | null = null;

  await prisma.$transaction(async (tx) => {
    // If activating, deactivate other periods first
    if (parsed.activate) {
      await tx.campPeriod.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    const period = await tx.campPeriod.create({
      data: {
        name: parsed.name,
        startDate: new Date(`${parsed.startDate}T00:00:00Z`),
        endDate: new Date(`${parsed.endDate}T00:00:00Z`),
        activeDays: JSON.stringify(parsed.activeDays),
        startTime: parsed.startTime,
        endTime: parsed.endTime,
        isActive: parsed.activate,
      },
    });
    createdPeriodId = period.id;

    // Compute the global next displayId
    const lastGirl = await tx.girl.findFirst({
      orderBy: { displayId: "desc" },
      select: { displayId: true },
    });
    let nextDisplayId = (lastGirl?.displayId ?? 0) + 1;

    for (const squadInput of parsed.squads) {
      if (squadInput.roster.length === 0) continue;

      // Find or create Squad by name
      let squad = await tx.squad.findUnique({
        where: { name: squadInput.name },
      });
      if (!squad) {
        const color = PALETTE_COLORS[squadInput.name] ?? "#C8A2C8";
        squad = await tx.squad.create({
          data: { name: squadInput.name, color },
        });
      }

      // Find max slot position already taken in this squad (across all periods)
      const lastSlot = await tx.slot.findFirst({
        where: { squadId: squad.id },
        orderBy: { position: "desc" },
        select: { position: true },
      });
      let nextPosition = (lastSlot?.position ?? 0) + 1;

      const upperName = squad.name.toUpperCase();

      for (const firstName of squadInput.roster) {
        // Create a new slot for each new girl (slots accumulate over time)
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
            firstName,
            age: 10, // default; admin can edit per girl in Phase 8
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
