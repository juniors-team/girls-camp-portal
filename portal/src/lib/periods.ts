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
 * Find the period currently in date range, if any. Returns null if today
 * falls outside every period — admin should be warned to create one.
 *
 * `prisma` is typed as a thin slice so this helper works against both
 * the real client and a $transaction context.
 */
export async function getActivePeriod(
  prisma: Pick<PrismaClient, "campPeriod">,
  now: Date = new Date()
): Promise<CampPeriod | null> {
  const today = startOfDayUTC(now);
  const candidates = await prisma.campPeriod.findMany({
    where: {
      startDate: { lte: today },
      endDate: { gte: today },
    },
    orderBy: { startDate: "desc" },
  });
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
