"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";
import {
  uploadPhotoFromDataUrl,
  uploadBinary,
  pathFromPublicUrl,
  deletePhoto,
} from "@/lib/supabase";
import { isValidPhotoDataUrl } from "@/lib/photo";
import type { LogoConfig } from "@/lib/day-2-types";
import { EXTRA_PRINT_MAX_LEN } from "@/lib/day-2-types";

type Result = { error: string } | { ok: true };
type UrlResult = { error: string } | { url: string };

/**
 * Mark Day 2 as IN_PROGRESS if it isn't already tracked.
 * Called on any meaningful save (logo upload, config save, etc.)
 * so the journey map shows a checkpoint even if she never submits.
 */
async function checkpointDay2(girlId: string) {
  // Idempotent + race-safe: two concurrent saves (autosave + button) used to
  // both find no row and both create → unique-constraint (girlId_day) throw.
  // upsert with an empty update never downgrades COMPLETED and can't collide.
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId, day: 2 } },
    update: {},
    create: { girlId, day: 2, status: "IN_PROGRESS" },
  });
}

const MAX_3D_BYTES = 128 * 1024 * 1024; // 128 MB — Meshy outputs can run large w/ baked textures
const ALLOWED_3D = new Set(["glb", "obj", "stl", "fbx"]);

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
export async function saveLogoConfigAction(
  payload: unknown
): Promise<Result> {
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

/**
 * Upload the 3D-render image (the Gemini output that's a 3D-looking
 * version of her 2D logo, before Meshy turns it into a real model).
 * Artifact(type='logo-3d-render').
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
  const path = `artifacts/${session.userId}/day-2/logo-3d-render.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 2, type: "logo-3d-render" },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 2,
        type: "logo-3d-render",
        url,
      },
    });
  });
  return { url };
}

/** Clear the 3D-render image. */
export async function clearLogo3DRenderAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 2, type: "logo-3d-render" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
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

/**
 * Upload the 3D logo (from Meshy) as raw binary.
 * Accepts: .glb, .obj, .stl, .fbx. Capped at 128MB.
 * Saved as Artifact(type='logo-3d') with the extension in metadata.
 */
export async function saveLogo3DAction(
  formData: FormData
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { error: "No file picked." };
  }
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  if (!ALLOWED_3D.has(ext)) {
    return { error: "Use .glb, .obj, .stl, or .fbx." };
  }
  if (file.size > MAX_3D_BYTES) {
    return { error: `File too big. Max 128MB.` };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const path = `artifacts/${session.userId}/day-2/logo-3d.${ext}`;
  const upload = await uploadBinary(
    buffer,
    path,
    file.type || "application/octet-stream"
  );
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 2, type: "logo-3d" },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 2,
        type: "logo-3d",
        url,
        metadata: { ext } as unknown as object,
      },
    });
  });
  return { url };
}

/**
 * Save the extra-print description (free text — anything brand-related she
 * wants printed: stars, a charm, a shape, a tiny figurine, etc.).
 * Column reused: Brand.extraPrintChoice (String?).
 */
export async function saveExtraPrintAction(
  text: string
): Promise<Result> {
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
  return { ok: true };
}

/**
 * Upload the 3D-render image for the EXTRA print object (the Gemini output
 * that takes her description and renders it as a simple white printable
 * 3D-looking form). Artifact(type='extra-print-3d-render').
 */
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
  const path = `artifacts/${session.userId}/day-2/extra-print-3d-render.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 2, type: "extra-print-3d-render" },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 2,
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
    where: { girlId: session.userId, day: 2, type: "extra-print-3d-render" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/**
 * Upload the EXTRA-print 3D model (from Meshy) as raw binary.
 * Accepts: .glb, .obj, .stl, .fbx. Capped at 128MB.
 * Saved as Artifact(type='extra-print-3d') with the extension in metadata.
 */
export async function saveExtraPrint3DAction(
  formData: FormData
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { error: "No file picked." };
  }
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  if (!ALLOWED_3D.has(ext)) {
    return { error: "Use .glb, .obj, .stl, or .fbx." };
  }
  if (file.size > MAX_3D_BYTES) {
    return { error: `File too big. Max 128MB.` };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const path = `artifacts/${session.userId}/day-2/extra-print-3d.${ext}`;
  const upload = await uploadBinary(
    buffer,
    path,
    file.type || "application/octet-stream"
  );
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 2, type: "extra-print-3d" },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 2,
        type: "extra-print-3d",
        url,
        metadata: { ext } as unknown as object,
      },
    });
  });
  return { url };
}

/** Clear the extra-print 3D model so she can re-upload. */
export async function clearExtraPrint3DAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 2, type: "extra-print-3d" },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/** Final Day 2 submit — flips DayProgress, unlocks Day 3. */
export async function submitDay2Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  // Sanity-check all required things are saved
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, artifacts: true },
  });
  if (!girl) return { error: "Girl not found." };
  if (!girl.brand?.logoConfig) return { error: "Logo config missing." };
  // Extra print (block 5+) is optional — no check needed.
  const hasVibe = girl.artifacts.some(
    (a) => a.day === 2 && a.type === "vibe-image"
  );
  const has2D = girl.artifacts.some(
    (a) => a.day === 2 && a.type === "logo-2d"
  );
  const has3DRender = girl.artifacts.some(
    (a) => a.day === 2 && a.type === "logo-3d-render"
  );
  const has3D = girl.artifacts.some(
    (a) => a.day === 2 && a.type === "logo-3d"
  );
  // Extra-print 3D render + model (blocks 6 & 7) are optional.
  if (!hasVibe) return { error: "Vibe image not uploaded yet." };
  if (!has2D) return { error: "2D logo not uploaded yet." };
  if (!has3DRender) return { error: "3D-render image not uploaded yet." };
  if (!has3D) return { error: "3D model file not uploaded yet." };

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
/** Clear the 3D logo so she can re-upload. */
export async function clearLogo3DAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 2, type: "logo-3d" },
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
 * Start Day 2 over — clears all Day 2 artifacts (vibe, logos, extra-print)
 * + resets Brand logo/color/tone fields and reverts DayProgress to IN_PROGRESS.
 * Brand name + description from Day 1 are KEPT.
 */
export async function redoDay2Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  // Delete all Day 2 artifacts from storage + DB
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
        extraPrintChoice: undefined,
      },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 2 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });

  return { ok: true };
}
