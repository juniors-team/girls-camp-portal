"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";
import {
  uploadPhotoFromDataUrl,
  pathFromPublicUrl,
  deletePhoto,
} from "@/lib/supabase";
import { isValidPhotoDataUrl } from "@/lib/photo";
import type { LogoConfig } from "@/lib/day-2-types";

type Result = { error: string } | { ok: true };
type UrlResult = { error: string } | { url: string };

/**
 * Mark Day 2 as IN_PROGRESS if it isn't already tracked.
 * Called on any meaningful save (logo upload, config save, etc.)
 * so the journey map shows a checkpoint even if she never submits.
 */
async function checkpointDay2(girlId: string) {
  // Idempotent + race-safe: two concurrent saves used to both create → unique
  // (girlId_day) throw. upsert with an empty update never downgrades COMPLETED.
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId, day: 2 } },
    update: {},
    create: { girlId, day: 2, status: "IN_PROGRESS" },
  });
}

const logoConfigSchema = z.object({
  shape: z.enum(["circle", "square", "badge", "abstract", "none"]),
  includesImage: z.boolean(),
  // Clamp overlong text instead of rejecting — a save should never hard-fail
  // just because a description/name ran past the limit.
  imageDescription: z
    .string()
    .optional()
    .default("")
    .transform((s) => s.trim().slice(0, 140)),
  fontStyle: z.enum(["serif", "sans", "script", "mono", "hand-drawn"]),
  contentType: z.enum(["initial", "word", "image", "combo"]),
  logoText: z
    .string()
    .optional()
    .default("")
    .transform((s) => s.trim().slice(0, 40)),
});

/** Save the logo config block. */
export async function saveLogoConfigAction(payload: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = logoConfigSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't save the logo config." };
  }
  const cfg: LogoConfig = {
    shape: parsed.data.shape,
    includesImage: parsed.data.includesImage,
    imageDescription: parsed.data.imageDescription,
    fontStyle: parsed.data.fontStyle,
    contentType: parsed.data.contentType,
    logoText: parsed.data.logoText,
  };
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { logoConfig: cfg as unknown as object },
    create: {
      girlId: session.userId,
      logoConfig: cfg as unknown as object,
    },
  });
  await checkpointDay2(session.userId);
  return { ok: true };
}

/** Upload the 2D logo image (from Gemini) → Artifact(type='logo-2d'). */
export async function saveLogo2DAction(dataUrl: string): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!isValidPhotoDataUrl(dataUrl)) {
    return { error: "Image didn't pass the format/size check." };
  }
  const path = `artifacts/${session.userId}/day-2/logo-2d.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 2, type: "logo-2d" },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 2,
        type: "logo-2d",
        url,
      },
    });
  });

  await checkpointDay2(session.userId);
  return { url };
}

/** Final Day 2 submit — flips DayProgress, unlocks Day 3 (Make It 3D). */
export async function submitDay2Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, artifacts: true },
  });
  if (!girl) return { error: "Girl not found." };
  if (!girl.brand?.logoConfig) return { error: "Logo config missing." };
  // Required to finish Day 2: vibe image (moodboard) + the 2D logo. The 3D
  // work is now its own day (Day 3).
  const hasVibe = girl.artifacts.some(
    (a) => a.day === 2 && a.type === "vibe-image"
  );
  const has2D = girl.artifacts.some(
    (a) => a.day === 2 && a.type === "logo-2d"
  );
  if (!hasVibe) return { error: "Moodboard not uploaded yet." };
  if (!has2D) return { error: "2D logo not uploaded yet." };

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 2 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 2,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/** Clear the 2D logo so she can re-upload. */
export async function clearLogo2DAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 2, type: "logo-2d" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/**
 * Edit Day 2 — revert DayProgress to IN_PROGRESS so she can tweak her
 * logo config / swap files without losing anything. All artifacts stay.
 */
export async function editDay2Action(): Promise<Result> {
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

/**
 * Start Day 2 over — clears all Day 2 artifacts (vibe/moodboard + 2D logo)
 * + resets Brand logo/color/tone fields and reverts DayProgress to IN_PROGRESS.
 * Brand name + description from Day 1 are KEPT.
 */
export async function redoDay2Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  const artifacts = await prisma.artifact.findMany({
    where: { girlId: session.userId, day: 2 },
  });
  for (const a of artifacts) {
    const path = pathFromPublicUrl(a.url.split("?")[0]);
    if (path) await deletePhoto(path);
  }

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 2 },
    });
    await tx.brand.update({
      where: { girlId: session.userId },
      data: {
        tone: undefined,
        feelingWords: undefined,
        audienceDetail: undefined,
        brandColors: undefined,
        customChips: undefined,
        logoConfig: undefined,
      },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 2 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });

  return { ok: true };
}
