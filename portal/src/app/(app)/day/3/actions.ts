"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import {
  uploadPhotoFromDataUrl,
  createSignedUpload,
  publicUrlForPath,
  pathFromPublicUrl,
  deletePhoto,
} from "@/lib/supabase";
import { isValidPhotoDataUrl } from "@/lib/photo";
import { EXTRA_PRINT_MAX_LEN } from "@/lib/day-2-types";

type Result = { error: string } | { ok: true };
type UrlResult = { error: string } | { url: string };

/**
 * Mark Day 3 (the 3D-model day) as IN_PROGRESS if not already tracked, so
 * the journey map shows a checkpoint even before she submits. Idempotent +
 * race-safe via upsert with an empty update (never downgrades COMPLETED).
 */
async function checkpointDay3(girlId: string) {
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId, day: 3 } },
    update: {},
    create: { girlId, day: 3, status: "IN_PROGRESS" },
  });
}

const MAX_3D_BYTES = 128 * 1024 * 1024; // 128 MB — Meshy outputs can run large w/ baked textures
// .zip covers Meshy's "download bundle" (model + textures zipped together).
const ALLOWED_3D = new Set(["glb", "obj", "stl", "fbx", "zip"]);

function extOf(fileName: string): string {
  return (fileName.split(".").pop() ?? "").toLowerCase();
}

/**
 * Mint a signed upload URL for a Day-3 3D file so the browser can PUT it
 * directly to Supabase — skipping the Vercel serverless body cap (~4.5MB).
 */
async function createDay33DUploadUrl(
  kind: "logo-3d" | "extra-print-3d",
  fileName: string,
  fileSize: number
): Promise<{ uploadUrl: string; path: string; ext: string } | { error: string }> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const ext = extOf(fileName);
  if (!ALLOWED_3D.has(ext)) {
    return { error: "Use .glb, .obj, .stl, .fbx, or a .zip from Meshy." };
  }
  if (typeof fileSize === "number" && fileSize > MAX_3D_BYTES) {
    return { error: "File too big. Max 128MB." };
  }
  const path = `artifacts/${session.userId}/day-3/${kind}.${ext}`;
  const signed = await createSignedUpload(path);
  if ("error" in signed) {
    return { error: `Couldn't start upload: ${signed.error}` };
  }
  return { uploadUrl: signed.uploadUrl, path, ext };
}

/**
 * Record a Day-3 3D file after the browser has uploaded it directly to
 * Supabase. Writes the artifact row and returns the public URL.
 */
async function recordDay33DUpload(
  kind: "logo-3d" | "extra-print-3d",
  path: string,
  ext: string
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!ALLOWED_3D.has(ext)) {
    return { error: "Unsupported file type." };
  }
  const expectedPrefix = `artifacts/${session.userId}/day-3/${kind}.`;
  if (!path.startsWith(expectedPrefix)) {
    return { error: "Bad upload path." };
  }
  const url = `${publicUrlForPath(path)}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 3, type: kind },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 3,
        type: kind,
        url,
        metadata: { ext } as unknown as object,
      },
    });
  });
  return { url };
}

/** Mint a signed upload URL for the logo 3D model. */
export async function createLogo3DUploadUrlAction(
  fileName: string,
  fileSize: number
) {
  return createDay33DUploadUrl("logo-3d", fileName, fileSize);
}

/** Record the logo 3D model after a direct browser upload. */
export async function recordLogo3DAction(
  path: string,
  ext: string
): Promise<UrlResult> {
  return recordDay33DUpload("logo-3d", path, ext);
}

/** Mint a signed upload URL for the extra-print 3D model. */
export async function createExtraPrint3DUploadUrlAction(
  fileName: string,
  fileSize: number
) {
  return createDay33DUploadUrl("extra-print-3d", fileName, fileSize);
}

/** Record the extra-print 3D model after a direct browser upload. */
export async function recordExtraPrint3DAction(
  path: string,
  ext: string
): Promise<UrlResult> {
  return recordDay33DUpload("extra-print-3d", path, ext);
}

/**
 * Upload the 3D-render image (the Gemini output that's a 3D-looking version
 * of her 2D logo, before Meshy turns it into a real model).
 * Artifact(day=3, type='logo-3d-render').
 */
export async function saveLogo3DRenderAction(
  dataUrl: string
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!isValidPhotoDataUrl(dataUrl)) {
    return { error: "Image didn't pass the format/size check." };
  }
  const path = `artifacts/${session.userId}/day-3/logo-3d-render.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 3, type: "logo-3d-render" },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 3,
        type: "logo-3d-render",
        url,
      },
    });
  });
  await checkpointDay3(session.userId);
  return { url };
}

/** Clear the 3D-render image. */
export async function clearLogo3DRenderAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 3, type: "logo-3d-render" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/** Clear the 3D logo model so she can re-upload. */
export async function clearLogo3DAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 3, type: "logo-3d" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/**
 * Save the extra-print description (free text — anything brand-related she
 * wants printed). Column reused: Brand.extraPrintChoice (String?).
 */
export async function saveExtraPrintAction(text: string): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (typeof text !== "string") {
    return { error: "Bad input." };
  }
  const clean = text.trim();
  if (clean.length < 2) {
    return { error: "Tell us a bit more — at least 2 letters." };
  }
  if (clean.length > EXTRA_PRINT_MAX_LEN) {
    return { error: `Keep it under ${EXTRA_PRINT_MAX_LEN} characters.` };
  }
  if (/[<>{}]/.test(clean)) {
    return { error: "No angle brackets or braces." };
  }
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { extraPrintChoice: clean },
    create: { girlId: session.userId, extraPrintChoice: clean },
  });
  await checkpointDay3(session.userId);
  return { ok: true };
}

/** Upload the 3D-render image for the EXTRA print object. */
export async function saveExtraPrint3DRenderAction(
  dataUrl: string
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!isValidPhotoDataUrl(dataUrl)) {
    return { error: "Image didn't pass the format/size check." };
  }
  const path = `artifacts/${session.userId}/day-3/extra-print-3d-render.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 3, type: "extra-print-3d-render" },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 3,
        type: "extra-print-3d-render",
        url,
      },
    });
  });
  return { url };
}

/** Clear the extra-print 3D-render image. */
export async function clearExtraPrint3DRenderAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 3, type: "extra-print-3d-render" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/** Clear the extra-print 3D model so she can re-upload. */
export async function clearExtraPrint3DAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 3, type: "extra-print-3d" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/** Final Day 3 submit — flips DayProgress, unlocks Day 4. */
export async function submitDay3Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { artifacts: true },
  });
  if (!girl) return { error: "Girl not found." };
  // Required: the 3D-render image (doable in Gemini). The Meshy 3D model
  // (logo-3d) is OPTIONAL — Meshy is a flaky external step. Extra print is
  // optional too.
  const has3DRender = girl.artifacts.some(
    (a) => a.day === 3 && a.type === "logo-3d-render"
  );
  if (!has3DRender) return { error: "3D-render image not uploaded yet." };

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 3 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 3,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/**
 * Edit Day 3 — revert DayProgress to IN_PROGRESS so she can swap files
 * without losing anything. All artifacts stay.
 */
export async function editDay3Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 3 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/**
 * Start Day 3 over — clears all Day 3 artifacts (3D renders + models) and the
 * extra-print description, reverts DayProgress to IN_PROGRESS. The Day 2 logo
 * is KEPT (that's the input to this day).
 */
export async function redoDay3Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  const artifacts = await prisma.artifact.findMany({
    where: { girlId: session.userId, day: 3 },
  });
  for (const a of artifacts) {
    const path = pathFromPublicUrl(a.url.split("?")[0]);
    if (path) await deletePhoto(path);
  }

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 3 },
    });
    await tx.brand.update({
      where: { girlId: session.userId },
      data: { extraPrintChoice: undefined },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 3 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });

  return { ok: true };
}
