"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type Result = { error: string } | { ok: true };

/** Launch — close Day 9 and, with it, the whole 6-stage journey. */
export async function submitDay9Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 9 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 9,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/** Reopen Day 9 (un-launch) — nothing is lost. */
export async function editDay9Action(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 9 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}
