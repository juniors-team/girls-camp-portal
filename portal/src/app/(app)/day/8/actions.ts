"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import { isValidPhotoDataUrl } from "@/lib/photo";
import {
  uploadPhotoFromDataUrl,
  createSignedUpload,
  publicUrlForPath,
  deletePhoto,
  parsePublicUrl,
  VIDEO_BUCKET,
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
    where: { girlId_day: { girlId, day: 8 } },
  });
  if (!existing) {
    await prisma.dayProgress.create({
      data: { girlId, day: 8, status: "IN_PROGRESS" },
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
    where: { girlId: session.userId, day: 8, type: ARTIFACT_KEYFRAME },
  });
  const mine = existing.filter((a) => metaStr(a.metadata, "keyframeId") === keyframeId);

  await prisma.$transaction(async (tx) => {
    if (mine.length) {
      await tx.artifact.deleteMany({ where: { id: { in: mine.map((a) => a.id) } } });
    }
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 8,
        type: ARTIFACT_KEYFRAME,
        url,
        metadata: { keyframeId, order } as Prisma.InputJsonValue,
      },
    });
  });
  await checkpointDay7(session.userId);
  return { url };
}

// ── Step 4a · final video (direct signed upload to Supabase) ─────
//
// The whole video used to stream through this server action, but Vercel
// caps server-action request bodies at ~4.5MB — so any real 15-second clip
// (10–120MB) failed. We now mint a signed upload URL and let the BROWSER PUT
// the file straight to the "girlsvideos" bucket, exactly like the Day-2
// 3D-model flow — skipping that cap entirely. (Ceiling is now the bucket's
// own 50MB limit, matched by MAX_VIDEO_BYTES.)

/** Mint a signed upload URL so the browser can PUT the video to Supabase. */
export async function createAdVideoUploadUrlAction(
  fileName: string,
  fileSize: number
): Promise<{ uploadUrl: string; path: string; ext: string } | { error: string }> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const ext = (fileName.split(".").pop() ?? "").toLowerCase();
  if (!ALLOWED_VIDEO_EXT.has(ext)) {
    return { error: "Use an .mp4, .mov, .webm, or .m4v file." };
  }
  if (typeof fileSize === "number" && fileSize > MAX_VIDEO_BYTES) {
    return { error: "That video's too big. Keep it under 50MB." };
  }
  const path = `artifacts/${session.userId}/day-7/ad-video.${ext}`;
  const signed = await createSignedUpload(path, VIDEO_BUCKET);
  if ("error" in signed) {
    return { error: `Couldn't start upload: ${signed.error}` };
  }
  return { uploadUrl: signed.uploadUrl, path, ext };
}

/** Record the video Artifact after the browser has uploaded it directly. */
export async function recordAdVideoAction(
  path: string,
  ext: string
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!ALLOWED_VIDEO_EXT.has(ext)) {
    return { error: "Unsupported file type." };
  }
  // Only accept a path inside this girl's own Day-7 folder.
  const expectedPrefix = `artifacts/${session.userId}/day-7/ad-video.`;
  if (!path.startsWith(expectedPrefix)) {
    return { error: "Bad upload path." };
  }
  const url = `${publicUrlForPath(path, VIDEO_BUCKET)}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 8, type: ARTIFACT_VIDEO },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 8,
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
      where: { girlId: session.userId, day: 8, type: ARTIFACT_POSTER },
    });
    await tx.artifact.create({
      data: { girlId: session.userId, day: 8, type: ARTIFACT_POSTER, url },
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
      day: 8,
      type: { in: [ARTIFACT_VIDEO, ARTIFACT_POSTER] },
    },
  });
  if (!ad) {
    return { error: "Upload your ad — the video, or a picture as your poster." };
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

export async function editDay7Action(): Promise<Result> {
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

/** Start the ad-making over — clears every Day 8 upload (keeps the Day 7
 *  idea/plan/storyboard and all earlier work). */
export async function redoDay7Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifacts = await prisma.artifact.findMany({
    where: {
      girlId: session.userId,
      day: 8,
      type: { in: [ARTIFACT_KEYFRAME, ARTIFACT_VIDEO, ARTIFACT_POSTER] },
    },
  });
  // Best-effort storage cleanup (don't gate the reset on it). Videos live in
  // VIDEO_BUCKET, keyframes/posters in the photos bucket — parsePublicUrl
  // reads the bucket off each URL so we delete from the right one.
  for (const a of artifacts) {
    const parsed = parsePublicUrl(a.url.split("?")[0]);
    if (parsed) await deletePhoto(parsed.path, parsed.bucket);
  }
  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { id: { in: artifacts.map((a) => a.id) } },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 8 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
