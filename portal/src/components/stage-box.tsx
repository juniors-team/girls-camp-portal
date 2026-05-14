/**
 * StageBox — one tile on the founder-journey map.
 *
 * 2px charcoal border, offset solid shadow, bg color comes from the
 * stage's color token. Renders as a Link when reachable, as a static
 * (visually dimmed) div when locked.
 *
 * Reusable in the dashboard journey grid AND the sidebar StageNav.
 */

import Link from "next/link";
import {
  STAGE_NAMES,
  stageColorVar,
  stageDayLabel,
  type StageStatus,
} from "@/lib/stages";

type Props = {
  stage: number;
  status: StageStatus;
  variant?: "card" | "row"; // card = journey-map tile, row = sidebar entry
};

function badge(status: StageStatus) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[100px] border-2 border-[var(--charcoal)] bg-[var(--mint)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]">
        <span aria-hidden>✓</span> Done
      </span>
    );
  }
  if (status === "in_progress" || status === "available") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[100px] border-2 border-[var(--charcoal)] bg-[var(--yellow)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]">
        <span
          aria-hidden
          className="inline-block size-1.5 rounded-full bg-[var(--coral-dark)]"
        />
        Now
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[100px] border-2 border-[var(--charcoal)]/40 bg-[var(--charcoal)]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]/60">
      Locked
    </span>
  );
}

export function StageBox({ stage, status, variant = "card" }: Props) {
  const name = STAGE_NAMES[stage];
  const dayLabel = stageDayLabel(stage);
  const isLocked = status === "locked";
  const href = isLocked ? "#" : `/stage/${stage}`;
  const bg = stageColorVar(stage);

  const inner = (
    <div
      className={[
        "relative group",
        "border-2 border-[var(--charcoal)] rounded-2xl",
        variant === "card" ? "p-5 sm:p-6" : "p-3",
        isLocked
          ? "opacity-50"
          : "shadow-[4px_4px_0_var(--charcoal)] transition-all duration-150 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_var(--charcoal)]",
      ].join(" ")}
      style={{ background: bg }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block font-display italic text-[28px] sm:text-[32px] leading-none font-medium text-[var(--charcoal)]/80">
            {stage}
          </span>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
            {name}
          </h3>
          <span className="mt-1.5 inline-block rounded-[100px] border-2 border-[var(--charcoal)] bg-white/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]">
            {dayLabel}
          </span>
        </div>
      </div>

      <div className="mt-3">{badge(status)}</div>
    </div>
  );

  if (isLocked) {
    return (
      <div
        aria-disabled
        aria-label={`Stage ${stage} ${name} — locked`}
        className="cursor-not-allowed"
      >
        {inner}
      </div>
    );
  }

  return (
    <Link
      href={href}
      aria-label={`Open stage ${stage}: ${name}`}
      className="block"
    >
      {inner}
    </Link>
  );
}
