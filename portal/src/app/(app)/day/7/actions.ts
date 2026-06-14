"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import { isValidPhotoDataUrl } from "@/lib/photo";
import {
  uploadPhotoFromDataUrl,
  uploadBinary,
  deletePhoto,
  pathFromPublicUrl,
} from "@/lib/supabase";
import {
  ARTIFACT_KEYFRAME,
  ARTIFACT_VIDEO,
  ARTIFACT_POSTER,
  ALLOWED_VIDEO_EXT,
  MAX_VIDEO_BYTES,
} from "@/lib/day-7-types";

type Result = { error: string } | { ok: true };
type UrlResult = { error: string } | { url: string };

async function checkpointDay7(girlId: string) {
  const existing = await prisma.dayProgress.findUnique({
    where: { girlId_day: { girlId, day: 7 } },
  });
  if (!existing) {
    await prisma.dayProgress.create({
      data: { girlId, day: 7, status: "IN_PROGRESS" },
    });
  }
}

/** Read a string off an Artifact's JSON metadata. */
function metaStr(metadata: Prisma.JsonValue | null, key: string): string | null {
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    const v = (metadata as Record<string, unknown>)[key];
    return typeof v === "string" ? v : null;
  }
  return null;
}

// ── Step 1 · keyframe pictures ───────────────────────────────────

const keyframeSchema = z.object({
  keyframeId: z.string().min(1).max(40),
  order: z.number().int().min(0).max(10),
  dataUrl: z.string(),
});

/** Upload one storyboard picture. Replaces the existing picture for the
 *  same keyframeId. */
export async function saveKeyframeImageAction(payload: unknown): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = keyframeSchema.safeParse(payload);
  if (!parsed.success) return { error: "Couldn't read that upload." };
  if (!isValidPhotoDataUrl(parsed.data.dataUrl)) {
    return { error: "Image didn't pass the format/size check." };
  }
  const { keyframeId, order, dataUrl } = parsed.data;

  const path = `artifacts/${session.userId}/day-7/keyframe-${keyframeId}.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) return { error: `Upload failed: ${upload.error}` };
  const url = `${upload.url}?v=${Date.now()}`;

  // Replace only this keyframe's artifact (match on metadata.keyframeId).
  const existing = await prisma.artifact.findMany({
    where: { girlId: session.userId, day: 7, type: ARTIFACT_KEYFRAME },
  });
  const mine = existing.filter((a) => metaStr(a.metadata, "keyframeId") === keyframeId);

  await prisma.$transaction(async (tx) => {
    if (mine.length) {
      await tx.artifact.deleteMany({ where: { id: { in: mine.map((a) => a.id) } } });
    }
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 7,
        type: ARTIFACT_KEYFRAME,
        url,
        metadata: { keyframeId, order } as Prisma.InputJsonValue,
      },
    });
  });
  await checkpointDay7(session.userId);
  return { url };
}

// ── Step 4a · final video (raw binary via FormData) ──────────────

export async function uploadAdVideoAction(formData: FormData): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "No video picked." };
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  if (!ALLOWED_VIDEO_EXT.has(ext)) {
    return { error: "Use an .mp4, .mov, .webm, or .m4v file." };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return { error: "That video's too big. Keep it under ~120MB." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const path = `artifacts/${session.userId}/day-7/ad-video.${ext}`;
  const upload = await uploadBinary(buffer, path, file.type || "video/mp4");
  if ("error" in upload) return { error: `Upload failed: ${upload.error}` };
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 7, type: ARTIFACT_VIDEO },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 7,
        type: ARTIFACT_VIDEO,
        url,
        metadata: { ext } as Prisma.InputJsonValue,
      },
    });
  });
  await checkpointDay7(session.userId);
  return { url };
}

// ── Step 4b · poster fallback (image data URL) ───────────────────

export async function uploadAdPosterAction(dataUrl: unknown): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!isValidPhotoDataUrl(dataUrl)) {
    return { error: "Image didn't pass the format/size check." };
  }
  const path = `artifacts/${session.userId}/day-7/ad-poster.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) return { error: `Upload failed: ${upload.error}` };
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 7, type: ARTIFACT_POSTER },
    });
    await tx.artifact.create({
      data: { girlId: session.userId, day: 7, type: ARTIFACT_POSTER, url },
    });
  });
  await checkpointDay7(session.userId);
  return { url };
}

// ── Submit · Edit · Redo ─────────────────────────────────────────

/** Close Stage 4. Needs a finished ad — the video OR a poster. */
export async function submitDay7Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const ad = await prisma.artifact.findFirst({
    where: {
      girlId: session.userId,
      day: 7,
      type: { in: [ARTIFACT_VIDEO, ARTIFACT_POSTER] },
    },
  });
  if (!ad) {
    return { error: "Upload your ad — the video, or a picture as your poster." };
  }

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 7 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 7,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

export async function editDay7Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 7 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/** Start the ad-making over — clears every Day 7 upload (keeps the Day 6
 *  idea/plan/storyboard and all earlier work). */
export async function redoDay7Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifacts = await prisma.artifact.findMany({
    where: {
      girlId: session.userId,
      day: 7,
      type: { in: [ARTIFACT_KEYFRAME, ARTIFACT_VIDEO, ARTIFACT_POSTER] },
    },
  });
  // Best-effort storage cleanup (don't gate the reset on it).
  for (const a of artifacts) {
    const path = pathFromPublicUrl(a.url.split("?")[0]);
    if (path) await deletePhoto(path);
  }
  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { id: { in: artifacts.map((a) => a.id) } },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 7 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
