"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";
import { day1Config } from "@/lib/prompt-builder/configs/day-1";
import type { Day1WorldDump } from "@/lib/prompt-builder/types";

const ideaCountSchema = z.coerce.number().int().min(3).max(5);

const brandKindSchema = z
  .enum(["product", "service", "app", "community", ""])
  .optional()
  .default("");

const saveDraftSchema = z.object({
  inputs: z.object({
    problem: z.string().trim().min(1).max(300),
    audience: z.string().trim().min(1).max(200),
    brandKind: brandKindSchema,
    whyDifferent: z.string().trim().max(300).optional().default(""),
    extraDetail: z.string().trim().max(300).optional().default(""),
    ideaCount: z.string().or(z.number()),
  }),
  builtPrompt: z.string().min(1),
});

const submitOutputsSchema = z.object({
  brandName: z.string().trim().min(2).max(40),
  idea: z.string().trim().min(1).max(400),
  targetAudience: z.string().trim().min(1).max(300),
  brandStory: z.string().trim().min(1).max(500),
});

export type ActionResult = { error: string } | { ok: true };

/**
 * Lenient autosave draft — fires on a debounce while she types (inputs
 * AND the post-ChatGPT outputs). Unlike saveDay1DraftAction it:
 *   - accepts partial / empty fields (never rejects a half-typed draft)
 *   - does NOT log PromptHistory (that's reserved for the copy action)
 * so a page refresh mid-typing restores exactly what she had.
 */
const autosaveInputsSchema = z
  .object({
    problem: z.string().max(300).optional().default(""),
    audience: z.string().max(200).optional().default(""),
    brandKind: brandKindSchema,
    whyDifferent: z.string().max(300).optional().default(""),
    extraDetail: z.string().max(300).optional().default(""),
    ideaCount: z.string().or(z.number()).optional().default("3"),
  })
  .partial();

const autosaveOutputsSchema = z
  .object({
    brandName: z.string().max(80).optional().default(""),
    idea: z.string().max(600).optional().default(""),
    targetAudience: z.string().max(400).optional().default(""),
    brandStory: z.string().max(800).optional().default(""),
  })
  .partial();

const autosaveDay1Schema = z.object({
  inputs: autosaveInputsSchema.optional(),
  outputs: autosaveOutputsSchema.optional(),
});

export async function autosaveDay1Action(payload: {
  inputs?: Record<string, string>;
  outputs?: Record<string, string>;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  const parsed = autosaveDay1Schema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't autosave." };
  }
  const inputs = parsed.data.inputs ?? {};
  const outputs = parsed.data.outputs ?? {};

  const countResult = ideaCountSchema.safeParse(inputs.ideaCount ?? "3");
  const ideaCount = countResult.success ? countResult.data : 3;

  const worldDump: Day1WorldDump = {
    problem: inputs.problem ?? "",
    audience: inputs.audience ?? "",
    brandKind: inputs.brandKind || "",
    whyDifferent: inputs.whyDifferent || undefined,
    extraDetail: inputs.extraDetail || undefined,
    ideaCount,
  };

  // Draft outputs land in the real Brand columns — same place submit
  // writes them, so hydration on the next load "just works". The day
  // stays editable until submitDay1Action flips DayProgress to COMPLETED.
  await prisma.$transaction(async (tx) => {
    await tx.brand.upsert({
      where: { girlId: session.userId },
      update: {
        worldDump: worldDump as unknown as object,
        name: outputs.brandName ?? undefined,
        description: outputs.idea ?? undefined,
        targetAudience: outputs.targetAudience ?? undefined,
        brandStory: outputs.brandStory ?? undefined,
      },
      create: {
        girlId: session.userId,
        worldDump: worldDump as unknown as object,
        name: outputs.brandName || null,
        description: outputs.idea || null,
        targetAudience: outputs.targetAudience || null,
        brandStory: outputs.brandStory || null,
      },
    });
    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 1 } },
      update: {},
      create: {
        girlId: session.userId,
        day: 1,
        status: "IN_PROGRESS",
      },
    });
  });

  return { ok: true };
}

/**
 * Save Day 1 input draft to Brand.worldDump + log the assembled prompt
 * to PromptHistory. Fires when she clicks "Copy prompt & open ChatGPT".
 * Idempotent — replaces the draft on each save.
 */
export async function saveDay1DraftAction(payload: {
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

  const countResult = ideaCountSchema.safeParse(parsed.data.inputs.ideaCount);
  if (!countResult.success) {
    return { error: "Pick a number between 3 and 5 for ideas." };
  }

  const worldDump: Day1WorldDump = {
    problem: parsed.data.inputs.problem,
    audience: parsed.data.inputs.audience,
    brandKind: parsed.data.inputs.brandKind || "",
    whyDifferent: parsed.data.inputs.whyDifferent || undefined,
    extraDetail: parsed.data.inputs.extraDetail || undefined,
    ideaCount: countResult.data,
  };

  // Persist within a small transaction so worldDump + history land together.
  await prisma.$transaction(async (tx) => {
    // Brand row was seeded for every girl; upsert is defensive only.
    await tx.brand.upsert({
      where: { girlId: session.userId },
      update: {
        worldDump: worldDump as unknown as object,
      },
      create: {
        girlId: session.userId,
        worldDump: worldDump as unknown as object,
      },
    });

    await tx.promptHistory.create({
      data: {
        girlId: session.userId,
        day: 1,
        task: day1Config.task,
        answers: parsed.data.inputs as unknown as object,
        prompt: parsed.data.builtPrompt,
      },
    });

    // Mark Day 1 as in-progress (it's no longer NOT_STARTED once a
    // draft is saved). submitDay1Action flips it to COMPLETED.
    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 1 } },
      update: { status: "IN_PROGRESS" },
      create: {
        girlId: session.userId,
        day: 1,
        status: "IN_PROGRESS",
      },
    });
  });

  return { ok: true };
}

/**
 * Final Day 1 submit. Writes idea/targetAudience/brandStory to Brand
 * columns and flips DayProgress(day=1) to COMPLETED, unlocking Day 2.
 */
export async function submitDay1Action(
  outputs: Record<string, string>
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  const parsed = submitOutputsSchema.safeParse(outputs);
  if (!parsed.success) {
    return {
      error:
        "All three fields need to be filled. Fill in idea, audience, and story.",
    };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: {
        name: parsed.data.brandName,
        description: parsed.data.idea,
        targetAudience: parsed.data.targetAudience,
        brandStory: parsed.data.brandStory,
      },
    });

    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 1 } },
      update: { status: "COMPLETED", completedAt: now },
      create: {
        girlId: session.userId,
        day: 1,
        status: "COMPLETED",
        completedAt: now,
      },
    });
  });

  return { ok: true };
}

/**
 * Reopen Day 1 for editing — KEEPS everything she submitted (idea,
 * audience, story, brand name, world dump) and just flips DayProgress
 * back to IN_PROGRESS so the form is editable again. She can tweak
 * any field and resubmit.
 */
export async function editDay1Action(): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 1 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/**
 * Start Day 1 over — clears the submitted outputs (idea / audience /
 * story / name) and reverts DayProgress to IN_PROGRESS so the girl can
 * iterate. Inputs (worldDump) are KEPT so she doesn't have to retype
 * her foundation just to try different ideas.
 *
 * If she wants a truly blank slate, she can manually clear the input
 * fields before resubmitting.
 */
export async function redoDay1Action(): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: {
        description: null,
        targetAudience: null,
        brandStory: null,
      },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 1 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });

  return { ok: true };
}
