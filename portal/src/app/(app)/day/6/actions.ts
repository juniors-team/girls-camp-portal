"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

type Result = { error: string } | { ok: true };

/** Mark Day 6 IN_PROGRESS the first time she saves anything — keeps the
 *  journey map honest even if she never submits. Never downgrades COMPLETED. */
async function checkpointDay6(girlId: string) {
  const existing = await prisma.dayProgress.findUnique({
    where: { girlId_day: { girlId, day: 6 } },
  });
  if (!existing) {
    await prisma.dayProgress.create({
      data: { girlId, day: 6, status: "IN_PROGRESS" },
    });
  }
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
 *  Day 5 draft; she confirms it or pastes a re-published one. */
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
  await checkpointDay6(session.userId);
  return { ok: true };
}

// ── Submit · Edit · Redo ─────────────────────────────────────────

/** Final Day 6 submit. Day 6's one job is to lock the official site link, so
 *  the day completes as long as a final URL is present — the locked Brand.siteUrl,
 *  or the Day 5 draft she's about to confirm. */
export async function submitDay6Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true },
  });
  if (!girl) return { error: "Girl not found." };

  const finalUrl = (girl.brand?.siteUrl ?? girl.brand?.siteUrlDraft ?? "").trim();
  if (!finalUrl) {
    return { error: "Lock your live link first." };
  }

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 6 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 6,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/** Reopen Day 6 without clearing anything. */
export async function editDay6Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 6 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/** Unlock the official link — clears Brand.siteUrl and reverts Day 6 to
 *  IN_PROGRESS. Every earlier day's work (and the Day 5 draft) stays. */
export async function redoDay6Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: { siteUrl: null },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 6 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
