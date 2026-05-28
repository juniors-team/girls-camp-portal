"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";
import { day2Config } from "@/lib/prompt-builder/configs/day-2";

const HEX = /^#?[0-9a-fA-F]{6}$/;

const saveDraftSchema = z.object({
  inputs: z.object({
    vibe: z.string().trim().min(1).max(80),
    colorDirection: z.string().trim().min(1).max(120),
    voiceTone: z.string().trim().min(1).max(100),
    extraDetail: z.string().trim().max(300).optional().default(""),
  }),
  builtPrompt: z.string().min(1),
});

const submitOutputsSchema = z.object({
  colorMain: z.string().trim().regex(HEX, "Use a 6-char hex like #FF8494"),
  colorAccent1: z.string().trim().regex(HEX, "Use a 6-char hex like #FCED9A"),
  colorAccent2: z.string().trim().regex(HEX, "Use a 6-char hex like #A7CAFF"),
  voiceUses: z.string().trim().min(1).max(400),
  voiceNever: z.string().trim().min(1).max(300),
});

export type ActionResult = { error: string } | { ok: true };

/** Normalize "ff8494" or "FF8494" or "#ff8494" to "#FF8494". */
function normalizeHex(value: string): string {
  const v = value.trim().replace(/^#/, "").toUpperCase();
  return `#${v}`;
}

/** Split a newline / comma-separated text into a clean string[] */
function splitLines(value: string): string[] {
  return value
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Save Day 2 input draft to Brand.worldDump (merged in alongside Day 1
 * inputs so we don't clobber them) + log to PromptHistory. Fires when
 * the girl clicks "Copy prompt & open ChatGPT".
 */
export async function saveDay2DraftAction(payload: {
  inputs: Record<string, string>;
  builtPrompt: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  const parsed = saveDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't read your inputs. Try filling them again." };
  }

  await prisma.$transaction(async (tx) => {
    // Merge Day 2 inputs into worldDump under a namespaced key, leaving
    // Day 1's worldDump fields untouched.
    const existing = await tx.brand.findUnique({
      where: { girlId: session.userId },
      select: { worldDump: true },
    });
    const prev =
      existing?.worldDump && typeof existing.worldDump === "object"
        ? (existing.worldDump as Record<string, unknown>)
        : {};
    const next = {
      ...prev,
      day2: {
        vibe: parsed.data.inputs.vibe,
        colorDirection: parsed.data.inputs.colorDirection,
        voiceTone: parsed.data.inputs.voiceTone,
        extraDetail: parsed.data.inputs.extraDetail || undefined,
      },
    };

    await tx.brand.upsert({
      where: { girlId: session.userId },
      update: { worldDump: next as unknown as object },
      create: {
        girlId: session.userId,
        worldDump: next as unknown as object,
      },
    });

    await tx.promptHistory.create({
      data: {
        girlId: session.userId,
        day: 2,
        task: day2Config.task,
        answers: parsed.data.inputs as unknown as object,
        prompt: parsed.data.builtPrompt,
      },
    });

    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 2 } },
      update: { status: "IN_PROGRESS" },
      create: {
        girlId: session.userId,
        day: 2,
        status: "IN_PROGRESS",
      },
    });
  });

  return { ok: true };
}

/**
 * Final Day 2 submit. Writes brandColors (JSON object), brandVoiceUses
 * (string[]), brandVoiceNever (string[]) to Brand columns and flips
 * DayProgress(day=2) to COMPLETED, unlocking Day 3.
 */
export async function submitDay2Action(
  outputs: Record<string, string>
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  const parsed = submitOutputsSchema.safeParse(outputs);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      error:
        first?.message ??
        "Fill in all 3 colors (hex codes) + both voice lists.",
    };
  }

  const colors = {
    main: normalizeHex(parsed.data.colorMain),
    accent1: normalizeHex(parsed.data.colorAccent1),
    accent2: normalizeHex(parsed.data.colorAccent2),
  };
  const voiceUses = splitLines(parsed.data.voiceUses);
  const voiceNever = splitLines(parsed.data.voiceNever);
  if (voiceUses.length === 0) {
    return { error: "Give me at least one phrase your brand says." };
  }
  if (voiceNever.length === 0) {
    return { error: "Give me at least one phrase your brand avoids." };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: {
        brandColors: colors as unknown as object,
        brandVoiceUses: voiceUses as unknown as object,
        brandVoiceNever: voiceNever as unknown as object,
      },
    });
    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 2 } },
      update: { status: "COMPLETED", completedAt: now },
      create: {
        girlId: session.userId,
        day: 2,
        status: "COMPLETED",
        completedAt: now,
      },
    });
  });

  return { ok: true };
}

/** Reopen Day 2 for editing without clearing data. */
export async function editDay2Action(): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 2 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/** Start Day 2 over — clears the visual identity outputs. */
export async function redoDay2Action(): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: {
        brandColors: Prisma.JsonNull,
        brandVoiceUses: Prisma.JsonNull,
        brandVoiceNever: Prisma.JsonNull,
      },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 2 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
