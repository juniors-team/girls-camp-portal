/**
 * StageNav — sidebar list of the 6 founder-journey stages.
 *
 * One entry per stage. State-coded: mint for done, charcoal for active,
 * dim for locked. Tap to open the stage (single-day stages forward
 * straight to the day; multi-day stages show a day picker).
 */

import Link from "next/link";
import {
  JOURNEY_STAGES,
  STAGE_NAMES,
  stageDayLabel,
  type StageStatus,
} from "@/lib/stages";

export type StageNavEntry = {
  stage: number;
  status: StageStatus;
};

type Props = {
  stages: StageNavEntry[];
  currentStage: number | null;
};

export function StageNav({ stages, currentStage }: Props) {
  return (
    <nav className="space-y-1.5" aria-label="Founder journey stages">
      <p className="px-2 mb-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
        Your journey
      </p>
      {stages.map(({ stage, status }) => {
        const isCurrent = stage === currentStage;
        const isDone = status === "completed";
        const isLocked = status === "locked";
        const href = isLocked ? "#" : `/stage/${stage}`;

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
            key={stage}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            aria-disabled={isLocked || undefined}
            tabIndex={isLocked ? -1 : undefined}
            className={`${pillBase} ${pillState}`}
          >
            <span className={`${numBase} ${numState}`} aria-hidden>
              {isDone ? "✓" : stage}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] font-semibold leading-tight">
                {STAGE_NAMES[stage]}
              </span>
              <span
                className={`block text-[11px] ${
                  isCurrent ? "text-white/70" : "opacity-70"
                }`}
              >
                {stageDayLabel(stage)}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Build the nav entries from a girl's dayProgress.
 * Convenience for server pages.
 */
export { JOURNEY_STAGES };
