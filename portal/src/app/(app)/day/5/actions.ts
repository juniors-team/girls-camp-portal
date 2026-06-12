"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import {
  PITCH_BULLET_COUNT,
  MAX_BULLET_LEN,
  MAX_TAGLINE_LEN,
  hydratePitchBullets,
  filledBulletCount,
} from "@/lib/day-5-types";

type Result = { error: string } | { ok: true };

/** Mark Day 5 IN_PROGRESS the first time she saves anything — keeps the
 *  journey map honest even if she never submits. Never downgrades COMPLETED. */
async function checkpointDay5(girlId: string) {
  const existing = await prisma.dayProgress.findUnique({
    where: { girlId_day: { girlId, day: 5 } },
  });
  if (!existing) {
    await prisma.dayProgress.create({
      data: { girlId, day: 5, status: "IN_PROGRESS" },
    });
  }
}

// ── 5 pitch bullets ──────────────────────────────────────────────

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
  await checkpointDay5(session.userId);
  return { ok: true };
}

// ── Tagline ──────────────────────────────────────────────────────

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
  await checkpointDay5(session.userId);
  return { ok: true };
}

// ── Final (official) site URL — the light-polish lock ────────────

const siteUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((s) => s === "" || /^https?:\/\//i.test(s), {
    message: "Your link should start with http:// or https://",
  });

/** Lock the final, official site URL → Brand.siteUrl. Prefilled from the
 *  Day 4 draft; she confirms it or pastes a re-published one. */
export async function saveFinalSiteUrlAction(url: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = siteUrlSchema.safeParse(url);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "That link looks off." };
  }
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { siteUrl: parsed.data },
    create: { girlId: session.userId, siteUrl: parsed.data },
  });
  await checkpointDay5(session.userId);
  return { ok: true };
}

// ── Submit · Edit · Redo ─────────────────────────────────────────

/** Final Day 5 submit. Pitch first-pass needs at least 3 of 5 bullets so
 *  the core (what · who · why) lands; tagline + final URL stay optional so
 *  the day isn't blocked when Day 4's deploy hasn't merged yet. */
export async function submitDay5Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true },
  });
  if (!girl) return { error: "Girl not found." };

  const bullets = hydratePitchBullets(girl.brand?.pitchBullets);
  if (filledBulletCount(bullets) < 3) {
    return { error: "Write at least 3 of your 5 pitch bullets first." };
  }

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 5 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 5,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/** Reopen Day 5 without clearing anything. */
export async function editDay5Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 5 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/** Start the pitch over — clears bullets + tagline (keeps the locked URL
 *  and every earlier day's work). */
export async function redoDay5Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      // Json column: setting [] actually clears it (undefined would skip).
      data: { pitchBullets: [] as unknown as Prisma.InputJsonValue, tagline: null },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 5 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
