"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { isValidPhotoDataUrl } from "@/lib/photo";
import {
  uploadPhotoFromDataUrl,
  pathFromPublicUrl,
  deletePhoto,
} from "@/lib/supabase";

/**
 * Mark Day 0 (The Drop / Setup) complete for the current girl.
 * Idempotent — re-running is a no-op once status is COMPLETED.
 */
export async function completeDropAction() {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    throw new Error("Not authenticated");
  }

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 0 } },
    create: {
      girlId: session.userId,
      day: 0,
      status: "COMPLETED",
      completedAt: now,
    },
    update: {
      status: "COMPLETED",
      completedAt: now,
    },
  });
}

export type SaveGirlPhotoResult = { error: string } | { ok: true };

const AGE_MIN = 8;
const AGE_MAX = 13;

/**
 * Save the girl's age. Day 0 step — gates Day-0 completion alongside
 * the photo + meet-team steps. Range locked to the camp's 8-13 window.
 */
export async function saveAgeAction(
  age: number
): Promise<{ error: string } | { ok: true }> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!Number.isInteger(age) || age < AGE_MIN || age > AGE_MAX) {
    return { error: "Pick an age between 8 and 13." };
  }
  await prisma.girl.update({
    where: { id: session.userId },
    data: { age },
  });
  return { ok: true };
}

/**
 * Save the girl's founder photo. Receives a base64 data URL from the
 * client camera/file picker, uploads it to Supabase Storage, and stores
 * the resulting public URL on `Girl.photoUrl`. Replaces any previous
 * photo for this girl (same path, upsert + cleanup).
 */
export async function saveGirlPhotoAction(
  dataUrl: string
): Promise<SaveGirlPhotoResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not authenticated." };
  }
  if (!isValidPhotoDataUrl(dataUrl)) {
    return {
      error: "Photo didn't pass the format/size check. Try a smaller image.",
    };
  }

  // Stable per-girl path so re-uploads overwrite cleanly.
  const path = `girls/${session.userId}/founder.jpg`;
  const result = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in result) {
    return { error: `Upload failed: ${result.error}` };
  }

  // Cache-bust the public URL so the new image is fetched immediately.
  const url = `${result.url}?v=${Date.now()}`;
  await prisma.girl.update({
    where: { id: session.userId },
    data: { photoUrl: url },
  });
  return { ok: true };
}

/**
 * Clear the girl's founder photo. Deletes the bucket object and nulls
 * the DB column. Not currently surfaced in the UI (the Drop flow only
 * lets her retake/replace), but kept here for admin clearing later.
 */
export async function clearGirlPhotoAction(): Promise<SaveGirlPhotoResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not authenticated." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    select: { photoUrl: true },
  });
  if (girl?.photoUrl) {
    const path = pathFromPublicUrl(girl.photoUrl.split("?")[0]);
    if (path) await deletePhoto(path);
  }
  await prisma.girl.update({
    where: { id: session.userId },
    data: { photoUrl: null },
  });
  return { ok: true };
}
