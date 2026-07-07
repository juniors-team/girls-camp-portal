/**
 * Period status + lifecycle helpers.
 *
 * Status is DERIVED from the period's date range, not stored. A period is:
 *   - upcoming  startDate is in the future
 *   - active    today is in [startDate, endDate]
 *   - ended     endDate is in the past
 *
 * "The current period" for any girl-facing request = the one period whose
 * range covers today. If multiple cover today (shouldn't happen — overlap
 * is blocked at create/edit), the one with the latest startDate wins.
 */

import type { PrismaClient, CampPeriod } from "@prisma/client";

export type PeriodStatus = "upcoming" | "active" | "ended";

export type PeriodLike = Pick<CampPeriod, "startDate" | "endDate">;

function startOfDayUTC(d: Date): Date {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
}

export function getPeriodStatus(period: PeriodLike, now: Date = new Date()): PeriodStatus {
  const today = startOfDayUTC(now);
  const start = startOfDayUTC(period.startDate);
  const end = startOfDayUTC(period.endDate);
  if (today.getTime() < start.getTime()) return "upcoming";
  if (today.getTime() > end.getTime()) return "ended";
  return "active";
}

export const PERIOD_STATUS_LABEL: Record<PeriodStatus, string> = {
  upcoming: "Upcoming",
  active: "Active",
  ended: "Ended",
};

/**
 * Find EVERY period currently in date range. Two (or more) camps can run on
 * the same calendar days — concurrent cohorts, each with its own squads.
 * Returns [] if today falls outside every period.
 *
 * `prisma` is typed as a thin slice so this helper works against both
 * the real client and a $transaction context.
 */
export async function getActivePeriods(
  prisma: Pick<PrismaClient, "campPeriod">,
  now: Date = new Date()
): Promise<CampPeriod[]> {
  const today = startOfDayUTC(now);
  return prisma.campPeriod.findMany({
    where: {
      startDate: { lte: today },
      endDate: { gte: today },
    },
    orderBy: { startDate: "desc" },
  });
}

/**
 * Find the period currently in date range, if any. Returns null if today
 * falls outside every period — admin should be warned to create one.
 *
 * When multiple periods run concurrently this returns the latest-starting
 * one. Prefer {@link getActivePeriods} anywhere that must see all of them
 * (login roster resolution, admin dashboard).
 */
export async function getActivePeriod(
  prisma: Pick<PrismaClient, "campPeriod">,
  now: Date = new Date()
): Promise<CampPeriod | null> {
  const candidates = await getActivePeriods(prisma, now);
  return candidates[0] ?? null;
}

/**
 * Check whether the given date range overlaps any other period.
 *
 * Two date ranges [a1, a2] and [b1, b2] overlap iff a1 <= b2 AND b1 <= a2
 * (inclusive on both ends since periods include their endpoints).
 *
 * `excludePeriodId` lets the edit form check against itself without false
 * positives.
 */
export async function checkPeriodOverlap(
  prisma: Pick<PrismaClient, "campPeriod">,
  startDate: Date,
  endDate: Date,
  excludePeriodId?: string
): Promise<{ overlaps: false } | { overlaps: true; conflictingName: string; conflictingId: string }> {
  const a1 = startOfDayUTC(startDate);
  const a2 = startOfDayUTC(endDate);
  const conflicting = await prisma.campPeriod.findFirst({
    where: {
      ...(excludePeriodId ? { NOT: { id: excludePeriodId } } : {}),
      startDate: { lte: a2 },
      endDate: { gte: a1 },
    },
    select: { id: true, name: true },
  });
  if (conflicting) {
    return {
      overlaps: true,
      conflictingId: conflicting.id,
      conflictingName: conflicting.name,
    };
  }
  return { overlaps: false };
}

export function isPastDate(yyyyMmDd: string, now: Date = new Date()): boolean {
  const today = startOfDayUTC(now).toISOString().slice(0, 10);
  return yyyyMmDd < today;
}
