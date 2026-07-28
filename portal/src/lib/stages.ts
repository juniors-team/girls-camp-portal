/**
 * Stage architecture — see content/STAGES.md (locked May 14, 2026).
 *
 * Days 0-9 are still where the work happens, but the user-facing mental
 * model is 6 stages. Stage status is DERIVED from DayProgress rows; no
 * schema change.
 *
 * Stage 0 (The Drop = Day 0) is a pre-stage (kit pickup, photo capture)
 * and is NOT rendered on the founder-journey map. Stages 1-6 are.
 */

export const STAGE_BY_DAY: Record<number, number> = {
  0: 0,
  1: 1,
  2: 2, // Brand Story — the look (2D logo + moodboard)
  3: 2, // Brand Story — the 3D model (Meshy)
  4: 3, // Production — Foundation
  5: 3, // Production — Ship
  6: 3, // Production — Polish
  7: 4, // Marketing
  8: 4, // Marketing
  9: 5, // Demo (Launch + pitch)
};

export const DAYS_BY_STAGE: Record<number, number[]> = {
  0: [0],
  1: [1],
  2: [2, 3],
  3: [4, 5, 6],
  4: [7, 8],
  5: [9],
};

export const STAGE_NAMES: Record<number, string> = {
  0: "The Drop",
  1: "Ideation",
  2: "Brand Story",
  3: "Production",
  4: "Marketing",
  5: "Demo",
};

export type StageColor =
  | "cream-deep"
  | "pink-soft"
  | "yellow"
  | "sky"
  | "coral"
  | "mint"
  | "lavender";

export const STAGE_COLORS: Record<number, StageColor> = {
  0: "cream-deep",
  1: "pink-soft",
  2: "yellow",
  3: "sky",
  4: "coral",
  5: "lavender", // Demo finale — soft lavender, distinct from Stage 4's coral
};

/**
 * Per-stage Rayda greeting (RAYDA_VOICE.md tone — opener register).
 * Shown in the speech bubble above the journey map.
 */
export const STAGE_GREETINGS: Record<number, string> = {
  0: "Welcome to camp. Day 0 is your photo and your kit.",
  1: "Hey founder. Day 1's the spark. Let's find your idea.",
  2: "Day 1 in the bag. Your brand gets a face — then we make it 3D.",
  3: "Brand identity locked. Time to build the thing.",
  4: "Your brand's real. Now we tell the world.",
  5: "Launch Day, founder. You walk in. You walk out a brand.",
};

export const ALL_DONE_GREETING =
  "Khalas — you made it. Five stages, one founder.";

/**
 * Per-day tagline shown on the Welcome hero next to the day name.
 * "Day 2. Brand Story — your brand gets a face."
 * Tone is Rayda's: tight, declarative, second person.
 */
export const DAY_TAGLINES: Record<number, string> = {
  1: "your idea takes shape",
  2: "your brand gets a face",
  3: "your logo goes 3D",
  4: "you build the thing",
  5: "you keep building",
  6: "you finish the build",
  7: "you tell the world",
  8: "you grow the audience",
  9: "you pitch, then you launch",
};

/**
 * Day the girl is "on" right now: first non-COMPLETED day in the journey,
 * skipping Day 0 (that's /drop, not the journey). Falls back to 9 if every
 * day's done; -1 only if Day 0 isn't even started, in which case the caller
 * should redirect to /drop anyway.
 */
export function getCurrentDay(dayProgress: DayProgressLike[]): number {
  for (let d = 1; d <= 9; d++) {
    const status =
      dayProgress.find((p) => p.day === d)?.status ?? "NOT_STARTED";
    if (status !== "COMPLETED") return d;
  }
  return 9;
}

export type StageStatus = "locked" | "available" | "in_progress" | "completed";

type DayProgressLike = { day: number; status: string };

/**
 * Derive a stage's status from the girl's DayProgress rows.
 *
 * - completed: every day in the stage has status === "COMPLETED"
 * - in_progress: at least one day has any non-default status
 * - available: previous stage is completed (or this is the first stage)
 * - locked: previous stage not completed
 */
export function getStageStatus(
  stage: number,
  dayProgress: DayProgressLike[]
): StageStatus {
  const days = DAYS_BY_STAGE[stage];
  if (!days) return "locked";

  const statuses = days.map(
    (d) => dayProgress.find((p) => p.day === d)?.status ?? "NOT_STARTED"
  );

  if (statuses.every((s) => s === "COMPLETED")) return "completed";
  if (statuses.some((s) => s !== "NOT_STARTED")) return "in_progress";

  if (stage <= 1) return "available";

  const prevDays = DAYS_BY_STAGE[stage - 1];
  const prevDone = prevDays.every(
    (d) => dayProgress.find((p) => p.day === d)?.status === "COMPLETED"
  );
  return prevDone ? "available" : "locked";
}

/**
 * The stage Rayda is "speaking from" in her dashboard greeting.
 * Skips stage 0 (pre-camp) — returns 1 even if Day 0 isn't done yet,
 * since the in-portal journey starts at Stage 1.
 * Returns -1 if every stage is completed.
 */
export function getCurrentStage(dayProgress: DayProgressLike[]): number {
  for (let s = 1; s <= 5; s++) {
    if (getStageStatus(s, dayProgress) !== "completed") return s;
  }
  return -1;
}

export function getStageGreeting(stage: number): string {
  if (stage === -1) return ALL_DONE_GREETING;
  return STAGE_GREETINGS[stage] ?? "Today's the day, founder.";
}

/**
 * Within a multi-day stage, pick the day to forward the girl to:
 * the first non-completed day, falling back to the last day if all are done.
 */
export function getNextDayInStage(
  stage: number,
  dayProgress: DayProgressLike[]
): number {
  const days = DAYS_BY_STAGE[stage];
  if (!days || days.length === 0) return 0;
  for (const day of days) {
    const status =
      dayProgress.find((p) => p.day === day)?.status ?? "NOT_STARTED";
    if (status !== "COMPLETED") return day;
  }
  return days[days.length - 1];
}

/**
 * The stages rendered on the founder-journey dashboard.
 * Stage 0 is intentionally excluded — see top-of-file comment.
 */
export const JOURNEY_STAGES: number[] = [1, 2, 3, 4, 5];

/**
 * Convert a stage color token to its `var(--...)` CSS reference.
 * Useful for inline styles where Tailwind utility classes can't be
 * dynamically composed (e.g., when looping stages).
 */
export function stageColorVar(stage: number): string {
  const tokenMap: Record<StageColor, string> = {
    "cream-deep": "var(--cream-deep)",
    "pink-soft": "var(--pink-soft)",
    yellow: "var(--yellow)",
    sky: "var(--sky)",
    coral: "var(--coral)",
    mint: "var(--mint)",
    lavender: "var(--lavender)",
  };
  return tokenMap[STAGE_COLORS[stage] ?? "cream-deep"];
}

/**
 * For the day-pill label inside a stage box. "Day 1", "Days 3·4·5".
 */
export function stageDayLabel(stage: number): string {
  const days = DAYS_BY_STAGE[stage] ?? [];
  if (days.length === 0) return "";
  if (days.length === 1) return `Day ${days[0]}`;
  return `Days ${days.join("·")}`;
}
