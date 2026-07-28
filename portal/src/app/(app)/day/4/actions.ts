"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import { normalizeSiteStructure, totalBlocks, type SiteStructure } from "@/lib/day-3-types";

type Result = { error: string } | { ok: true };

// All girls build a landing page — format is fixed, not chosen.
// Brand kind aligns with Day 1's worldDump.brandKind.
const brandKindSchema = z.enum([
  "product",
  "service",
  "app",
  "community",
]);

const wireframeBlockSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.string().min(1).max(40),
  props: z
    .object({
      title: z.string().trim().max(60).optional(),
    })
    .default({}),
  align: z.enum(["left", "center", "right"]).optional(),
});

const wireframePageSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().max(24).default(""),
  blocks: z.array(wireframeBlockSchema).max(40),
});

const siteStructureSchema = z.object({
  brandKind: brandKindSchema.nullable(),
  pages: z.array(wireframePageSchema).max(8),
});

/**
 * Save the wireframe structure: brandKind + ordered list of blocks.
 * This is the centerpiece of Day 4 — saved on every change (debounced
 * client-side).
 */
export async function saveSiteStructureAction(
  payload: unknown
): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = siteStructureSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't save your wireframe." };
  }
  const structure: SiteStructure = {
    brandKind: parsed.data.brandKind,
    pages: parsed.data.pages.map((p) => ({
      id: p.id,
      name: p.name ?? "",
      blocks: p.blocks.map((b) => ({
        id: b.id,
        type: b.type,
        props: { title: b.props?.title ?? "" },
        ...(b.align ? { align: b.align } : {}),
      })),
    })),
  };
  const json = structure as unknown as Prisma.InputJsonValue;
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { siteStructure: json },
    create: {
      girlId: session.userId,
      siteStructure: json,
    },
  });
  return { ok: true };
}

/**
 * Edit Day 4 — reopens without clearing any data.
 * Flips DayProgress back to IN_PROGRESS so the wireframe builder is editable.
 */
export async function editDay3Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 4 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/**
 * Start Day 4 over — clears the wireframe (siteStructure)
 * and reverts DayProgress to IN_PROGRESS. Brand name + all prior work kept.
 */
export async function redoDay3Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: {
        siteStructure: undefined,
      },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 4 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}

/**
 * Save the exported Google Stitch code she pasted back (Day 4 deliverable).
 * Called on blur so the paste isn't lost. Day 5 deploys this to Replit.
 */
const stitchCodeSchema = z.string().max(600_000);
export async function saveStitchCodeAction(code: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = stitchCodeSchema.safeParse(code);
  if (!parsed.success) {
    return { error: "That code is too long to save." };
  }
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { stitchCode: parsed.data },
    create: { girlId: session.userId, stitchCode: parsed.data },
  });
  return { ok: true };
}

/** Final Day 4 submit — saves the Stitch code, flips DayProgress, unlocks Day 5. */
export async function submitDay3Action(code: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsedCode = stitchCodeSchema.safeParse(code);
  if (!parsedCode.success) {
    return { error: "That code is too long to save." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true },
  });
  if (!girl) return { error: "Girl not found." };

  const structure = normalizeSiteStructure(girl.brand?.siteStructure);
  if (!structure.brandKind) {
    return { error: "Pick what kind of brand it is." };
  }
  const blockCount = totalBlocks(structure.pages);
  if (blockCount < 3) {
    return { error: "Place at least 3 blocks on your wireframe." };
  }
  if (!parsedCode.data.trim()) {
    return { error: "Paste your code from Google Stitch first." };
  }

  // Persist the pasted Stitch code with the submission.
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { stitchCode: parsedCode.data },
    create: { girlId: session.userId, stitchCode: parsedCode.data },
  });

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 4 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 4,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}
