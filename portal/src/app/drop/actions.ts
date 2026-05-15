"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { isValidPhotoDataUrl } from "@/lib/photo";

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

/**
 * Save the girl's founder photo. `dataUrl` is a base64 JPEG/PNG/WEBP
 * data URL produced by the client camera or file picker. Replaces any
 * previous photo for this girl.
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
  await prisma.girl.update({
    where: { id: session.userId },
    data: { photoUrl: dataUrl },
  });
  return { ok: true };
}
