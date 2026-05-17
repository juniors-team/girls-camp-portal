"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPeriodOverlap } from "@/lib/periods";
import { isValidPhotoDataUrl } from "@/lib/photo";
import {
  uploadPhotoFromDataUrl,
  pathFromPublicUrl,
  deletePhoto,
} from "@/lib/supabase";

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

const existingSquadSchema = z.object({
  periodSquadId: z.string().min(1),
  squadId: z.string().min(1),
  squadName: z.string().min(1),
  leadName: z.string().trim().min(1).max(80).nullable(),
  addRoster: z.array(rosterEntrySchema).max(50),
});

const newSquadSchema = z.object({
  name: z.string().trim().min(2).max(40),
  leadName: z.string().trim().min(1).max(80).nullable(),
  addRoster: z.array(rosterEntrySchema).max(50),
});

const editPayloadSchema = z.object({
  periodId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  activeDays: z.array(z.enum(DAY_CODES)).min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  existingSquads: z.array(existingSquadSchema),
  newSquads: z.array(newSquadSchema),
});

export type EditPeriodResult =
  | { error: string }
  | { ok: true; message: string };

/**
 * Update an existing CampPeriod end-to-end:
 * - Period fields (name, dates, days, times, activate)
 * - Existing squad leads (PeriodSquad.leadName) — by id
 * - Append new girls into existing squads (no destruction of existing rows)
 * - Add brand-new squads to this period with their leads + initial roster
 *
 * Does NOT remove squads or girls — those flows need confirmation UX and
 * are deferred to a follow-up.
 */
export async function updatePeriodAction(
  _prev: EditPeriodResult | null,
  formData: FormData
): Promise<EditPeriodResult> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    return { error: "Not authorized." };
  }

  const raw = formData.get("payload");
  if (typeof raw !== "string") return { error: "Missing form payload." };

  let parsed: z.infer<typeof editPayloadSchema>;
  try {
    parsed = editPayloadSchema.parse(JSON.parse(raw));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Invalid form data." };
  }

  if (parsed.startDate > parsed.endDate) {
    return { error: "Start date must be before end date." };
  }
  if (parsed.startTime >= parsed.endTime) {
    return { error: "Start time must be before end time." };
  }

  // Block overlap with other periods (excluding self)
  const overlap = await checkPeriodOverlap(
    prisma,
    new Date(`${parsed.startDate}T00:00:00Z`),
    new Date(`${parsed.endDate}T00:00:00Z`),
    parsed.periodId
  );
  if (overlap.overlaps) {
    return {
      error: `Dates overlap with "${overlap.conflictingName}". Pick a range that doesn't collide.`,
    };
  }

  await prisma.$transaction(async (tx) => {
    // Update the period itself (no isActive — status is date-derived)
    await tx.campPeriod.update({
      where: { id: parsed.periodId },
      data: {
        name: parsed.name,
        startDate: new Date(`${parsed.startDate}T00:00:00Z`),
        endDate: new Date(`${parsed.endDate}T00:00:00Z`),
        activeDays: parsed.activeDays,
        startTime: parsed.startTime,
        endTime: parsed.endTime,
      },
    });

    // Look up the next global displayId once and bump as we add girls
    const lastGirl = await tx.girl.findFirst({
      orderBy: { displayId: "desc" },
      select: { displayId: true },
    });
    let nextDisplayId = (lastGirl?.displayId ?? 0) + 1;

    // 3. Update existing PeriodSquad rows + append any new girls to them
    for (const sq of parsed.existingSquads) {
      await tx.periodSquad.update({
        where: { id: sq.periodSquadId },
        data: { leadName: sq.leadName },
      });

      if (sq.addRoster.length === 0) continue;

      const lastSlot = await tx.slot.findFirst({
        where: { squadId: sq.squadId },
        orderBy: { position: "desc" },
        select: { position: true },
      });
      let nextPosition = (lastSlot?.position ?? 0) + 1;
      const upperName = sq.squadName.toUpperCase();

      for (const entry of sq.addRoster) {
        const slot = await tx.slot.create({
          data: {
            squadId: sq.squadId,
            position: nextPosition,
            memberCode: `${upperName}-${String(nextPosition).padStart(2, "0")}`,
          },
        });
        nextPosition++;

        await tx.girl.create({
          data: {
            displayId: nextDisplayId,
            slotId: slot.id,
            periodId: parsed.periodId,
            firstName: entry.firstName,
            lastName: entry.lastName,
            age: 10,
            brand: { create: {} },
          },
        });
        nextDisplayId++;
      }
    }

    // 4. Add new squads to this period + their initial rosters
    for (const sq of parsed.newSquads) {
      let squad = await tx.squad.findUnique({ where: { name: sq.name } });
      if (!squad) {
        const color = PALETTE_COLORS[sq.name] ?? "#C8A2C8";
        squad = await tx.squad.create({
          data: { name: sq.name, color },
        });
      }

      // Block duplicate PeriodSquad for the same (period, squad)
      const existing = await tx.periodSquad.findUnique({
        where: {
          periodId_squadId: {
            periodId: parsed.periodId,
            squadId: squad.id,
          },
        },
      });
      if (existing) continue; // silently skip — squad is already in this period

      await tx.periodSquad.create({
        data: {
          periodId: parsed.periodId,
          squadId: squad.id,
          leadName: sq.leadName,
        },
      });

      if (sq.addRoster.length === 0) continue;

      const lastSlot = await tx.slot.findFirst({
        where: { squadId: squad.id },
        orderBy: { position: "desc" },
        select: { position: true },
      });
      let nextPosition = (lastSlot?.position ?? 0) + 1;
      const upperName = squad.name.toUpperCase();

      for (const entry of sq.addRoster) {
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
            periodId: parsed.periodId,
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

  redirect("/admin");
}

export type SaveLeadPhotoResult = { error: string } | { ok: true };

/**
 * Save (or clear) the squad lead's photo for a given PeriodSquad row.
 * Pass `null` for dataUrl to clear the photo.
 */
export async function saveLeadPhotoAction(
  periodSquadId: string,
  dataUrl: string | null
): Promise<SaveLeadPhotoResult> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    return { error: "Not authorized." };
  }
  if (dataUrl !== null && !isValidPhotoDataUrl(dataUrl)) {
    return {
      error: "Photo didn't pass the format/size check. Try a smaller image.",
    };
  }

  // If the row already has a photo URL, schedule deletion of that object
  // so the bucket doesn't accumulate orphans on replace/clear.
  const existing = await prisma.periodSquad.findUnique({
    where: { id: periodSquadId },
    select: { leadPhotoUrl: true },
  });
  const oldPath = existing?.leadPhotoUrl
    ? pathFromPublicUrl(existing.leadPhotoUrl.split("?")[0])
    : null;

  let newUrl: string | null = null;
  if (dataUrl !== null) {
    const path = `leads/${periodSquadId}/photo.jpg`;
    const result = await uploadPhotoFromDataUrl(dataUrl, path);
    if ("error" in result) {
      return { error: `Upload failed: ${result.error}` };
    }
    newUrl = `${result.url}?v=${Date.now()}`;
  }

  await prisma.periodSquad.update({
    where: { id: periodSquadId },
    data: { leadPhotoUrl: newUrl },
  });

  // Best-effort cleanup of the prior object if the path changed (different
  // periodSquadId paths shouldn't happen, but on clear we want the file
  // gone too).
  if (oldPath && (newUrl === null || !oldPath.includes(periodSquadId))) {
    await deletePhoto(oldPath);
  }

  return { ok: true };
}
