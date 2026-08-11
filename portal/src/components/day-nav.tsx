/**
 * Day navigation — sidebar (desktop) or drawer (mobile).
 * Days 0-9 with progress status: completed (mint) · active (charcoal) ·
 * available (cream hover) · locked (dim).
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
  3: "Make It 3D",
  4: "The Foundation",
  5: "Go Live",
  6: "The Polish",
  7: "The Story",
  8: "Girlstagram",
  9: "Launch Day",
};

export function getDayTitle(day: number) {
  return DAY_TITLES[day] ?? `Day ${day}`;
}

/**
 * Per-day Rayda greeting (from content/RAYDA_VOICE.md §5).
 * Phase 4+ may move these into a content file; inline for now.
 */
const DAY_GREETINGS: Record<number, string> = {
  0: "Welcome to camp. Day 0 is your photo and your kit pickup.",
  1: "Hey founder. Today's the day we find your spark. Let's go.",
  2: "Your brand gets a face today. Logo, colors, the whole look.",
  3: "Today your logo leaves the page — we turn it into a real 3D model in Meshy.",
  4: "Time to build your brand a place to live on the internet.",
  5: "A design is a promise. Today you keep it — your site goes live on Replit.",
  6: "Polish day. Little fixes, big difference — then lock your live URL.",
  7: "Today we tell your story. Frame by frame.",
  8: "Your ad. 15 seconds. Make people feel something.",
  9: "Launch Day. Your pitch, your booth, your moment. Walk in a founder.",
};

export function getDayGreeting(day: number | null) {
  if (day === null) return "Khalas — every day's done. Look at you, founder.";
  return DAY_GREETINGS[day] ?? `Today is Day ${day}. ${getDayTitle(day)}.`;
}

export function DayNav({ days, currentDay }: { days: DayInfo[]; currentDay: number | null }) {
  return (
    <nav className="space-y-1.5" aria-label="Camp days">
      <p className="px-2 mb-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
        9-day camp
      </p>
      {days.map((d) => {
        const isCurrent = d.day === currentDay;
        const isDone = d.status === "completed";
        const isLocked = d.status === "locked";
        const href = isLocked ? "#" : `/day/${d.day}`;

        const pillBase =
          "flex items-center gap-2.5 px-3 py-2.5 rounded-xl border-2 transition";

        const pillState = isCurrent
          ? "bg-[var(--charcoal)] border-[var(--charcoal)] text-white"
          : isDone
          ? "bg-[var(--mint)] border-[var(--mint-deep)] text-[var(--charcoal)]"
          : isLocked
          ? "border-transparent opacity-40 cursor-not-allowed"
          : "border-transparent hover:bg-white/50 text-[var(--charcoal)]";

        const numBase =
          "shrink-0 size-7 rounded-full flex items-center justify-center text-xs font-bold border border-[rgba(229,74,98,0.18)]";
        const numState = isCurrent
          ? "bg-[var(--yellow)] text-[var(--charcoal)]"
          : isDone
          ? "bg-[var(--mint-deep)] text-white border-[var(--mint-deep)]"
          : "bg-white/60 text-[var(--charcoal)]";

        return (
          <Link
            key={d.day}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            aria-disabled={isLocked || undefined}
            tabIndex={isLocked ? -1 : undefined}
            className={`${pillBase} ${pillState}`}
          >
            <span className={`${numBase} ${numState}`} aria-hidden>
              {isDone ? "✓" : d.day}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] font-semibold leading-tight">
                Day {d.day}
              </span>
              <span
                className={`block text-[11px] ${
                  isCurrent ? "text-white/70" : "opacity-70"
                }`}
              >
                {d.title}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
