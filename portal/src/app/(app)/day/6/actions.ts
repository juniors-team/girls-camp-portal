"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import {
  MAX_AUDIENCE_LEN,
  MAX_FEELING_LEN,
  MAX_MESSAGE_LEN,
  MAX_ACTION_LEN,
  MAX_CONCEPT_LEN,
  MAX_PLAN_LEN,
  MAX_TITLE_LEN,
  MAX_IMAGE_PROMPT_LEN,
  MAX_CAPTION_LEN,
  MAX_MOTION_LEN,
  type AdIdea,
  hydrateAdIdea,
  adIdeaComplete,
  hydrateStoryboard,
  storyboardReady,
} from "@/lib/day-6-types";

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

// ── 1 · The ad idea (4 marketing concepts) ───────────────────────

const adIdeaSchema = z.object({
  audience: z.string().max(MAX_AUDIENCE_LEN),
  feeling: z.string().max(MAX_FEELING_LEN),
  message: z.string().max(MAX_MESSAGE_LEN),
  action: z.string().max(MAX_ACTION_LEN),
  concept: z.string().max(MAX_CONCEPT_LEN).optional().default(""),
});

/** Save the 4-tap ad idea (debounced). decidedAt is set server-side on the
 *  first save and preserved after, so it records when she locked the idea. */
export async function saveAdIdeaAction(payload: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = adIdeaSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't save your ad idea." };
  }

  const existing = await prisma.brand.findUnique({
    where: { girlId: session.userId },
    select: { adIdea: true },
  });
  const prevDecidedAt = hydrateAdIdea(existing?.adIdea).decidedAt;

  const idea: AdIdea = {
    ...parsed.data,
    decidedAt: prevDecidedAt || new Date().toISOString(),
  };
  const json = idea as unknown as Prisma.InputJsonValue;

  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { adIdea: json },
    create: { girlId: session.userId, adIdea: json },
  });
  await checkpointDay6(session.userId);
  return { ok: true };
}

// ── 2 · The AI plan → keyframe storyboard ────────────────────────

const storyboardSchema = z.object({
  keyframes: z
    .array(
      z.object({
        id: z.string().max(40),
        title: z.string().max(MAX_TITLE_LEN),
        imagePrompt: z.string().max(MAX_IMAGE_PROMPT_LEN),
      })
    )
    .max(8),
  scenes: z
    .array(
      z.object({
        id: z.string().max(40),
        caption: z.string().max(MAX_CAPTION_LEN),
        motion: z.string().max(MAX_MOTION_LEN),
      })
    )
    .max(8),
});

const adPlanSchema = z.object({
  raw: z.string().max(MAX_PLAN_LEN),
  storyboard: storyboardSchema,
});

/** Save the raw ChatGPT plan + the parsed/edited storyboard (debounced).
 *  The storyboard is re-normalized server-side (scenes === keyframes-1). */
export async function saveAdPlanAction(payload: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = adPlanSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't save your ad plan." };
  }

  // Normalize the storyboard so the start→end invariant always holds.
  const normalized = hydrateStoryboard(parsed.data.storyboard);
  const storyboardJson = (normalized ?? { keyframes: [], scenes: [] }) as unknown as Prisma.InputJsonValue;

  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { adPlan: parsed.data.raw, adStoryboard: storyboardJson },
    create: {
      girlId: session.userId,
      adPlan: parsed.data.raw,
      adStoryboard: storyboardJson,
    },
  });
  await checkpointDay6(session.userId);
  return { ok: true };
}

// ── Submit · Edit · Redo ─────────────────────────────────────────

/** Final Day 6 submit. Needs all 4 idea concepts + a structurally-ready
 *  storyboard (≥4 frames, ≥3 scenes, scenes === frames-1). */
export async function submitDay6Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const brand = await prisma.brand.findUnique({
    where: { girlId: session.userId },
    select: { adIdea: true, adStoryboard: true },
  });

  const idea = hydrateAdIdea(brand?.adIdea);
  if (!adIdeaComplete(idea)) {
    return { error: "Fill in all 4 — who, feeling, message, and the action." };
  }
  const storyboard = hydrateStoryboard(brand?.adStoryboard);
  if (!storyboardReady(storyboard)) {
    return { error: "Get your ad plan from ChatGPT first — you need at least 4 frames." };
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

/** Start the ad over — clears the idea, plan, and storyboard (keeps every
 *  earlier day's work). */
export async function redoDay6Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: {
        adIdea: Prisma.DbNull,
        adPlan: null,
        adStoryboard: Prisma.DbNull,
      },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 6 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
