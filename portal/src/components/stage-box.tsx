"use client";

/**
 * StageBox — one tile on the founder-journey grid dashboard.
 *
 * Locked taps shake the card and route Rayda's message through the
 * shared bubble at the top of the layout, so all of her dialogue
 * comes from one place instead of inline pop-ups.
 */

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  STAGE_NAMES,
  stageColorVar,
  stageDayLabel,
  type StageStatus,
} from "@/lib/stages";
import { useRayda } from "./rayda-context";

type Props = {
  stage: number;
  status: StageStatus;
};

function StateBadge({ status }: { status: StageStatus }) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[100px] border border-[rgba(229,74,98,0.18)] bg-[var(--mint)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]">
        <span aria-hidden>✓</span> Done
      </span>
    );
  }
  if (status === "in_progress" || status === "available") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[100px] border border-[rgba(229,74,98,0.18)] bg-[var(--yellow)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]">
        <span
          aria-hidden
          className="inline-block size-1.5 rounded-full bg-[var(--coral-dark)]"
        />
        Now
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[100px] border border-[rgba(229,74,98,0.18)]/40 bg-[var(--charcoal)]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]/60">
      Locked
    </span>
  );
}

export function StageBox({ stage, status }: Props) {
  const name = STAGE_NAMES[stage];
  const dayLabel = stageDayLabel(stage);
  const isLocked = status === "locked";
  const bg = stageColorVar(stage);
  const { say } = useRayda();

  const [shake, setShake] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  function handleLockedClick() {
    setShake(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShake(false);
    }, 600);

    const prev = STAGE_NAMES[stage - 1] ?? "the previous stage";
    say(
      <>
        That one&apos;s{" "}
        <i style={{ color: "var(--coral)", fontStyle: "italic" }}>locked</i>
        , founder. Finish{" "}
        <b style={{ color: "var(--charcoal)" }}>{prev}</b> first.
      </>,
      3000
    );
  }

  const cardClasses = [
    "block w-full text-left",
    "border border-[rgba(229,74,98,0.18)] rounded-2xl",
    "p-5 sm:p-6",
    isLocked
      ? "opacity-50 cursor-pointer"
      : "shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] transition-all duration-150 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
    shake ? "box-shaking" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const cardInner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block font-display italic text-[28px] sm:text-[32px] leading-none font-medium text-[var(--charcoal)]/80">
            {stage}
          </span>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
            {name}
          </h3>
          <span className="mt-1.5 inline-block rounded-[100px] border border-[rgba(229,74,98,0.18)] bg-white/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]">
            {dayLabel}
          </span>
        </div>
      </div>
      <div className="mt-3">
        <StateBadge status={status} />
      </div>
    </>
  );

  if (isLocked) {
    return (
      <button
        type="button"
        onClick={handleLockedClick}
        aria-label={`Stage ${stage} ${name} — locked`}
        className={cardClasses}
        style={{ background: bg }}
      >
        {cardInner}
      </button>
    );
  }

  return (
    <Link
      href={`/stage/${stage}`}
      aria-label={`Open stage ${stage}: ${name}`}
      className={cardClasses}
      style={{ background: bg }}
    >
      {cardInner}
    </Link>
  );
}
