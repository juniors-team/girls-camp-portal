"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { isValidPhotoDataUrl } from "@/lib/photo";
import {
  uploadPhotoFromDataUrl,
  deletePhoto,
  pathFromPublicUrl,
} from "@/lib/supabase";
import { isValidSiteUrl, normalizeSiteUrl } from "@/lib/day-4-types";

type Result = { error: string } | { ok: true };
type UrlResult = { error: string } | { url: string };

const SCREENSHOT_TYPE = "site-screenshot";

/**
 * Save her live Replit URL as a draft (Brand.siteUrlDraft). Fired on blur
 * so the link isn't lost mid-flow. Light-touch: saves whatever non-empty
 * value she has so far — final validation happens on submit.
 */
export async function saveSiteUrlDraftAction(url: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (typeof url !== "string" || url.length > 2000) {
    return { error: "That link is too long." };
  }
  const value = url.trim() ? normalizeSiteUrl(url) : "";
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { siteUrlDraft: value || null },
    create: { girlId: session.userId, siteUrlDraft: value || null },
  });
  // Mark Day 4 in progress the moment she starts pasting a link.
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 4 } },
    update: { status: "IN_PROGRESS" },
    create: { girlId: session.userId, day: 4, status: "IN_PROGRESS" },
  });
  return { ok: true };
}

/**
 * Upload a screenshot of her live app. Saves to the photos bucket and
 * creates / replaces the Artifact(day=4, type='site-screenshot').
 */
export async function saveSiteScreenshotAction(
  dataUrl: string
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!isValidPhotoDataUrl(dataUrl)) {
    return { error: "Image didn't pass the format/size check." };
  }

  // Stable path so re-uploads overwrite cleanly.
  const path = `artifacts/${session.userId}/day-4/site-screenshot.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    await tx.artifact.deleteMany({
      where: { girlId: session.userId, day: 4, type: SCREENSHOT_TYPE },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 4,
        type: SCREENSHOT_TYPE,
        url,
      },
    });
  });

  return { url };
}

/** Remove her uploaded screenshot — used if she wants to retake it. */
export async function clearSiteScreenshotAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: { girlId: session.userId, day: 4, type: SCREENSHOT_TYPE },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

/**
 * Final Day 4 submit. Requires a valid live URL (the screenshot is
 * encouraged but not required — a girl who can't screenshot still finishes).
 * Saves siteUrlDraft and flips DayProgress(day=4) to COMPLETED, unlocking
 * Day 5 (observe → fix → finalize).
 */
export async function submitDay4Action(url: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (typeof url !== "string" || !isValidSiteUrl(url)) {
    return { error: "Paste your live link (it should start with https://)." };
  }
  const value = normalizeSiteUrl(url);

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.brand.upsert({
      where: { girlId: session.userId },
      update: { siteUrlDraft: value },
      create: { girlId: session.userId, siteUrlDraft: value },
    });
    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 4 } },
      update: { status: "COMPLETED", completedAt: now },
      create: {
        girlId: session.userId,
        day: 4,
        status: "COMPLETED",
        completedAt: now,
      },
    });
  });
  return { ok: true };
}

/** Reopen Day 4 for editing without clearing her link or screenshot. */
export async function editDay4Action(): Promise<Result> {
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

/** Start Day 4 over — clears the live URL + screenshot. Earlier days kept. */
export async function redoDay4Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: { siteUrlDraft: null },
    });
    const artifact = await tx.artifact.findFirst({
      where: { girlId: session.userId, day: 4, type: SCREENSHOT_TYPE },
    });
    if (artifact) {
      const path = pathFromPublicUrl(artifact.url.split("?")[0]);
      if (path) await deletePhoto(path);
      await tx.artifact.delete({ where: { id: artifact.id } });
    }
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 4 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
