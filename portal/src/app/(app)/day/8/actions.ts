"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import { isValidPhotoDataUrl } from "@/lib/photo";
import { uploadPhotoFromDataUrl } from "@/lib/supabase";
import { ARTIFACT_KEYFRAME } from "@/lib/day-7-types";
import { MAX_IG_USERNAME_LEN, MAX_IG_CAPTION_LEN } from "@/lib/day-8-types";

type Result = { error: string } | { ok: true };
type UrlResult = { error: string } | { url: string };

async function checkpointDay8(girlId: string) {
  const existing = await prisma.dayProgress.findUnique({
    where: { girlId_day: { girlId, day: 8 } },
  });
  if (!existing) {
    await prisma.dayProgress.create({
      data: { girlId, day: 8, status: "IN_PROGRESS" },
    });
  }
}

function metaStr(metadata: Prisma.JsonValue | null, key: string): string | null {
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    const v = (metadata as Record<string, unknown>)[key];
    return typeof v === "string" ? v : null;
  }
  return null;
}

// ── Keyframe upload (kept for Day 7 import) ─────────────────────

const keyframeSchema = z.object({
  keyframeId: z.string().min(1).max(40),
  order: z.number().int().min(0).max(10),
  dataUrl: z.string(),
});

export async function saveKeyframeImageAction(
  payload: unknown
): Promise<UrlResult> {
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

  const existing = await prisma.artifact.findMany({
    where: { girlId: session.userId, day: 8, type: ARTIFACT_KEYFRAME },
  });
  const mine = existing.filter(
    (a) => metaStr(a.metadata, "keyframeId") === keyframeId
  );

  await prisma.$transaction(async (tx) => {
    if (mine.length) {
      await tx.artifact.deleteMany({
        where: { id: { in: mine.map((a) => a.id) } },
      });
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
  await checkpointDay8(session.userId);
  return { url };
}

// ── Girlstagram profile ─────────────────────────────────────────

export async function saveIgProfileAction(
  username: string
): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const clean = username
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, MAX_IG_USERNAME_LEN);

  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { igUsername: clean },
    create: { girlId: session.userId, igUsername: clean },
  });
  await checkpointDay8(session.userId);
  return { ok: true };
}

// ── Girlstagram caption ─────────────────────────────────────────

export async function saveIgCaptionAction(
  caption: string
): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const trimmed = caption.slice(0, MAX_IG_CAPTION_LEN);

  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { igCaption: trimmed },
    create: { girlId: session.userId, igCaption: trimmed },
  });
  await checkpointDay8(session.userId);
  return { ok: true };
}

// ── Submit · Edit · Redo ────────────────────────────────────────

export async function submitDay8Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const brand = await prisma.brand.findUnique({
    where: { girlId: session.userId },
    select: { igUsername: true, igCaption: true },
  });
  if (!brand?.igUsername?.trim()) {
    return { error: "Pick a username for your Girlstagram." };
  }
  if (!brand?.igCaption?.trim()) {
    return { error: "Write a caption for your post." };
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

export async function editDay8Action(): Promise<Result> {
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

export async function redoDay8Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: { igUsername: null, igCaption: null },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 8 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
