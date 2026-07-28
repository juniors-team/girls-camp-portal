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
import {
  PITCH_BULLET_COUNT,
  MAX_BULLET_LEN,
  MAX_TAGLINE_LEN,
  hydratePitchBullets,
} from "@/lib/day-5-types";

type Result = { error: string } | { ok: true };

/** Mark Day 9 IN_PROGRESS the first time she checks anything — keeps the
 *  journey map honest even if she never launches. Never downgrades COMPLETED. */
async function checkpointDay9(girlId: string) {
  const existing = await prisma.dayProgress.findUnique({
    where: { girlId_day: { girlId, day: 9 } },
  });
  if (!existing) {
    await prisma.dayProgress.create({
      data: { girlId, day: 9, status: "IN_PROGRESS" },
    });
  }
}

// ── Pitch: 5 bullets + tagline (written here on Day 9) ───────────

const pitchBulletsSchema = z
  .array(z.string().max(MAX_BULLET_LEN))
  .max(PITCH_BULLET_COUNT);

/** Save the 5 pitch bullets (debounced client-side). Stored as a length-5
 *  array; blanks are kept so each slot stays aligned to its beat. */
export async function savePitchBulletsAction(payload: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = pitchBulletsSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't save your pitch bullets." };
  }
  const bullets = hydratePitchBullets(parsed.data);
  const json = bullets as unknown as Prisma.InputJsonValue;
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { pitchBullets: json },
    create: { girlId: session.userId, pitchBullets: json },
  });
  await checkpointDay9(session.userId);
  return { ok: true };
}

const taglineSchema = z.string().max(MAX_TAGLINE_LEN);

/** Save the one-line tagline (debounced). */
export async function saveTaglineAction(text: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = taglineSchema.safeParse(text);
  if (!parsed.success) {
    return { error: `Keep your tagline under ${MAX_TAGLINE_LEN} characters.` };
  }
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { tagline: parsed.data.trim() },
    create: { girlId: session.userId, tagline: parsed.data.trim() },
  });
  await checkpointDay9(session.userId);
  return { ok: true };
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
  await checkpointDay9(session.userId);
  return { ok: true };
}

// ── Launch (submit) · Re-open (edit) ─────────────────────────────

/** Launch — lock the pitch and close Day 9, and with it the whole
 *  6-stage journey. The gate is the pitch itself: she's confirmed she
 *  knows it by heart, said it out loud, and timed it under 90s. Booth
 *  items stay optional — the physical build may finish at the booth. */
export async function submitDay9Action(): Promise<Result> {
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
    where: { girlId_day: { girlId: session.userId, day: 9 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 9,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/** Reopen Day 9 (un-launch) without clearing the checklist. */
export async function editDay9Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 9 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}
