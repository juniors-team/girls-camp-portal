"use client";

/**
 * StageBox — one tile on the founder-journey grid dashboard.
 *
 * 2px charcoal border, offset solid shadow, bg color comes from the
 * stage's color token. Renders as a Link when reachable, as a button
 * (with shake + Rayda lock-pop) when locked.
 *
 * IMPORTANT: the lock-pop bubble is a SIBLING of the card — not a
 * child — because the locked card uses opacity-50, and CSS opacity
 * cascades to descendants. Keeping the bubble outside means it stays
 * fully opaque even when Stage N is dimmed.
 */

import { useState, useRef, useEffect } from "react";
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
};

function StateBadge({ status }: { status: StageStatus }) {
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

function LockPop({ stage }: { stage: number }) {
  return (
    <div
      role="status"
      className="absolute z-30 left-1/2 -translate-x-1/2 top-full mt-3 w-[min(280px,90%)] border-2 border-[var(--charcoal)] rounded-2xl px-4 py-3 shadow-[3px_3px_0_var(--charcoal)] pointer-events-none"
      style={{ background: "#FFFFFF", fontFamily: "var(--font-hand)" }}
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--coral)] m-0">
        Rayda
      </p>
      <p className="mt-0.5 text-sm text-[var(--charcoal)] leading-snug m-0">
        That one&apos;s{" "}
        <i style={{ color: "var(--coral)", fontStyle: "italic" }}>locked</i>
        , founder. Finish{" "}
        <b style={{ color: "var(--charcoal)" }}>
          {STAGE_NAMES[stage - 1] ?? "the previous stage"}
        </b>{" "}
        first.
      </p>
    </div>
  );
}

export function StageBox({ stage, status }: Props) {
  const name = STAGE_NAMES[stage];
  const dayLabel = stageDayLabel(stage);
  const isLocked = status === "locked";
  const bg = stageColorVar(stage);

  const [shake, setShake] = useState(false);
  const [popVisible, setPopVisible] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  function handleLockedClick() {
    setShake(true);
    setPopVisible(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShake(false);
      setPopVisible(false);
    }, 2600);
  }

  const cardClasses = [
    "block w-full text-left",
    "border-2 border-[var(--charcoal)] rounded-2xl",
    "p-5 sm:p-6",
    isLocked
      ? "opacity-50 cursor-pointer"
      : "shadow-[4px_4px_0_var(--charcoal)] transition-all duration-150 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_var(--charcoal)]",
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
          <span className="mt-1.5 inline-block rounded-[100px] border-2 border-[var(--charcoal)] bg-white/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]">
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
      <div className="relative">
        <button
          type="button"
          onClick={handleLockedClick}
          aria-label={`Stage ${stage} ${name} — locked`}
          className={cardClasses}
          style={{ background: bg }}
        >
          {cardInner}
        </button>
        {popVisible && <LockPop stage={stage} />}
      </div>
    );
  }

  return (
    <div className="relative">
      <Link
        href={`/stage/${stage}`}
        aria-label={`Open stage ${stage}: ${name}`}
        className={cardClasses}
        style={{ background: bg }}
      >
        {cardInner}
      </Link>
    </div>
  );
}
