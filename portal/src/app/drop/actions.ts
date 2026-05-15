"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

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
