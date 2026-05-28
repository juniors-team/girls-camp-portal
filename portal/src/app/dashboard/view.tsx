"use client";

import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { CursorSparkles } from "@/components/cursor-sparkles/CursorSparkles";

type Props = {
  founderName: string;
  founderId: string;
  slotLabel: string;
  photoUrl: string | null;
  currentDay: number;
  currentStageName: string;
  dayTagline: string;
  allDone: boolean;
  isFirstVisit: boolean;
};

/**
 * Dashboard / Welcome — coral full-bleed hero shown on every login
 * after Day 0 is complete. Rayda greets the founder by name with her
 * photo on the right and the current day's headline.
 */
export function DashboardView({
  founderName,
  founderId,
  slotLabel,
  photoUrl,
  currentDay,
  currentStageName,
  dayTagline,
  allDone,
  isFirstVisit,
}: Props) {
  const greeting = allDone
    ? "Khalas,"
    : isFirstVisit
    ? "Welcome to camp,"
    : "Back at it,";
  return (
    <main className="relative min-h-dvh bg-[var(--coral)] overflow-hidden">
      <CursorSparkles />
      {/* Decorative scattered dots */}
      <span aria-hidden className="pointer-events-none absolute top-[12%] left-[18%] size-3 rounded-full bg-[var(--yellow)] border border-[rgba(229,74,98,0.18)]" />
      <span aria-hidden className="pointer-events-none absolute top-[8%] left-[52%] size-2.5 rounded-full bg-white border border-[rgba(229,74,98,0.18)]" />
      <span aria-hidden className="pointer-events-none absolute bottom-[18%] left-[28%] size-3.5 rounded-full bg-[var(--mint)] border border-[rgba(229,74,98,0.18)]" />
      <span aria-hidden className="pointer-events-none absolute bottom-[10%] right-[36%] size-2.5 rounded-full bg-[var(--yellow)] border border-[rgba(229,74,98,0.18)]" />
      <span aria-hidden className="pointer-events-none absolute top-[42%] right-[6%] size-2 rounded-full bg-[var(--sky)] border border-[rgba(229,74,98,0.18)]" />

      {/* Top-right logout — keeps the user un-stranded without crowding the hero */}
      <div className="absolute top-5 right-5 z-20">
        <LogoutButton />
      </div>

      <div className="relative z-10 min-h-dvh flex items-center justify-center max-w-5xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-10 lg:gap-8 items-center w-full">
          {/* LEFT — copy column */}
          <div className="min-w-0">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="inline-flex items-center gap-2 bg-[var(--coral-dark)] text-white border border-[rgba(229,74,98,0.18)] rounded-[100px] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em]">
                <span aria-hidden className="size-1.5 rounded-full bg-[var(--yellow)]" />
                Girls Camp · ID {founderId} · Squad {slotLabel}
              </span>
              <span
                className="text-[var(--cream)] text-2xl -rotate-3"
                style={{ fontFamily: "var(--font-script)" }}
              >
                {greeting}
              </span>
            </div>

            <h1 className="mt-6 font-display italic font-medium text-white leading-none tracking-tight text-[88px] sm:text-[120px] lg:text-[140px]">
              <span className="text-[var(--yellow)]">founder</span>
              <span className="text-white">.</span>
            </h1>

            {allDone ? (
              <p className="mt-4 text-cream-200 text-[var(--cream)] text-lg sm:text-xl leading-snug">
                Nine days. Six stages. One founder.
              </p>
            ) : (
              <p className="mt-4 text-[var(--cream)] text-lg sm:text-xl leading-snug">
                <b className="text-white">Day {currentDay}.</b>{" "}
                <span className="inline-flex items-center bg-[var(--yellow)] border border-[rgba(229,74,98,0.18)] text-[var(--charcoal)] rounded-[100px] px-2.5 py-0.5 text-sm font-bold mx-1 align-baseline">
                  {currentStageName}
                </span>
                <span> — {dayTagline}.</span>
              </p>
            )}

            <DayDotTracker
              currentDay={currentDay}
              allDone={allDone}
            />

            <div className="mt-8 flex items-center gap-5 flex-wrap">
              <Link
                href="/journey"
                className="inline-flex items-center gap-2 bg-[var(--cream)] border border-[rgba(229,74,98,0.18)] rounded-[100px] px-6 py-3 text-sm font-bold uppercase tracking-[0.08em] text-[var(--charcoal)] shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] transition"
              >
                See your journey
                <span aria-hidden>→</span>
              </Link>
              <span
                className="text-[var(--cream)] text-xl -rotate-2"
                style={{ fontFamily: "var(--font-script)" }}
              >
                — Rayda
              </span>
            </div>
          </div>

          {/* RIGHT — photo card */}
          <div className="flex justify-center lg:justify-end">
            <div className="relative">
              {/* Yellow ring (background offset) */}
              <span
                aria-hidden
                className="absolute -top-2 -left-2 size-[228px] sm:size-[260px] rounded-full bg-[var(--yellow)] border border-[rgba(229,74,98,0.18)]"
              />
              {/* Pink ring (other offset) */}
              <span
                aria-hidden
                className="absolute -bottom-2 -left-3 size-[228px] sm:size-[260px] rounded-full bg-[var(--pink-hot)] border border-[rgba(229,74,98,0.18)]"
              />
              {/* The photo itself */}
              <div className="relative size-[228px] sm:size-[260px] rounded-full bg-[var(--cream)] border border-[rgba(229,74,98,0.18)] overflow-hidden flex items-center justify-center">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl}
                    alt={`${founderName} — founder photo`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    className="text-[var(--brown)] text-base px-4 text-center"
                    style={{ fontFamily: "var(--font-hand)" }}
                  >
                    Your founder photo
                  </span>
                )}
              </div>

              {/* Handwritten name tag */}
              <span
                aria-hidden
                className="absolute -bottom-3 right-2 bg-white border border-[rgba(229,74,98,0.18)] rounded-[100px] px-4 py-1 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] -rotate-2"
                style={{
                  fontFamily: "var(--font-script)",
                  fontSize: 22,
                  color: "var(--charcoal)",
                }}
              >
                {founderName}
              </span>

              {/* Small sky dot accent */}
              <span
                aria-hidden
                className="absolute -bottom-6 left-1/2 size-3 rounded-full bg-[var(--sky)] border border-[rgba(229,74,98,0.18)]"
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function DayDotTracker({
  currentDay,
  allDone,
}: {
  currentDay: number;
  allDone: boolean;
}) {
  return (
    <div className="mt-6 flex items-center gap-3">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--cream)]">
        Day {allDone ? 9 : currentDay} of 9
      </span>
      <div className="flex items-center gap-1.5">
        {Array.from({ length: 9 }, (_, i) => {
          const day = i + 1;
          const done = day < currentDay || allDone;
          const here = !allDone && day === currentDay;
          return (
            <span
              key={day}
              aria-hidden
              className={[
                "size-3 rounded-full border border-[rgba(229,74,98,0.18)]",
                here
                  ? "bg-[var(--yellow)]"
                  : done
                  ? "bg-white"
                  : "bg-[var(--coral-dark)]",
              ].join(" ")}
            />
          );
        })}
      </div>
    </div>
  );
}
