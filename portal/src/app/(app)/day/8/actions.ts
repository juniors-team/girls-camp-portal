"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import {
  ALL_PREP_KEYS,
  hydrateChecklist,
  pitchPrepReady,
} from "@/lib/day-8-types";

type Result = { error: string } | { ok: true };

/** Mark Day 8 IN_PROGRESS the first time she checks anything — keeps the
 *  journey map honest even if she never submits. Never downgrades COMPLETED. */
async function checkpointDay8(girlId: string) {
  const existing = await prisma.dayProgress.findUnique({
    where: { girlId_day: { girlId, day: 8 } },
  });
  if (!existing) {
    await prisma.dayProgress.create({
      data: { girlId, day: 8, status: "IN_PROGRESS" },
    });
  }
}

// ── Demo-prep checklist ──────────────────────────────────────────

const checklistSchema = z.array(z.string()).max(ALL_PREP_KEYS.length * 2);

/** Save the checked prep-item keys (debounced client-side). Unknown keys
 *  are stripped server-side so the stored set is always valid. */
export async function saveDemoChecklistAction(payload: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = checklistSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't save your checklist." };
  }
  const keys = hydrateChecklist(parsed.data);
  const json = keys as unknown as Prisma.InputJsonValue;
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { demoChecklist: json },
    create: { girlId: session.userId, demoChecklist: json },
  });
  await checkpointDay8(session.userId);
  return { ok: true };
}

// ── Submit · Edit ────────────────────────────────────────────────

/** Close Stage 5. The day is light, so the only gate is the pitch itself:
 *  she's confirmed she knows it by heart, said it out loud, and timed it.
 *  Booth items stay optional — the physical build may finish after camp. */
export async function submitDay8Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true },
  });
  if (!girl) return { error: "Girl not found." };

  const checked = hydrateChecklist(girl.brand?.demoChecklist);
  if (!pitchPrepReady(checked)) {
    return { error: "Check off your 3 pitch boxes first — know it, say it, time it." };
  }

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 8 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 8,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/** Reopen Day 8 without clearing the checklist. */
export async function editDay8Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 8 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}
