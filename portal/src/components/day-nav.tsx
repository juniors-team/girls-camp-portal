/**
 * Day navigation — sidebar (desktop) or drawer (mobile).
 * Days 0-9 with progress status: ✓ done · • in-progress · locked · current
 */

import Link from "next/link";

export type DayStatus = "locked" | "available" | "in_progress" | "completed";

export type DayInfo = {
  day: number;
  title: string;
  status: DayStatus;
};

const DAY_TITLES: Record<number, string> = {
  0: "The Drop",
  1: "The Spark",
  2: "The Look",
  3: "The Foundation",
  4: "The Words",
  5: "The Pitch",
  6: "The Story",
  7: "The Ad",
  8: "Stage It",
  9: "Launch Day",
};

export function getDayTitle(day: number) {
  return DAY_TITLES[day] ?? `Day ${day}`;
}

export function DayNav({ days, currentDay }: { days: DayInfo[]; currentDay: number | null }) {
  return (
    <nav className="space-y-1" aria-label="Camp days">
      <p className="text-xs font-medium text-stone-500 uppercase tracking-wider px-2 mb-2">
        9-Day Camp
      </p>
      {days.map((d) => {
        const isCurrent = d.day === currentDay;
        const href = d.status === "locked" ? "#" : `/day/${d.day}`;
        return (
          <Link
            key={d.day}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={[
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition",
              isCurrent
                ? "bg-stone-900 text-white"
                : d.status === "locked"
                ? "text-stone-400 cursor-not-allowed"
                : "text-stone-700 hover:bg-stone-100",
            ].join(" ")}
          >
            <span
              className={[
                "size-6 rounded-full flex items-center justify-center text-xs font-medium shrink-0",
                d.status === "completed"
                  ? "bg-emerald-100 text-emerald-700"
                  : d.status === "in_progress"
                  ? "bg-amber-100 text-amber-700"
                  : isCurrent
                  ? "bg-white/20 text-white"
                  : "bg-stone-100 text-stone-500",
              ].join(" ")}
            >
              {d.status === "completed" ? "✓" : d.day}
            </span>
            <span className="flex-1">
              <span className={`block font-medium ${isCurrent ? "text-white" : ""}`}>
                Day {d.day}
              </span>
              <span className={`block text-xs ${isCurrent ? "text-white/70" : "text-stone-500"}`}>
                {d.title}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export const DAY_TITLES_MAP = DAY_TITLES;
