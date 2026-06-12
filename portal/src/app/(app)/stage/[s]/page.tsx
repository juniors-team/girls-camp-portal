import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import {
  STAGE_NAMES,
  DAYS_BY_STAGE,
  getStageStatus,
  stageColorVar,
} from "@/lib/stages";
import { getDayTitle } from "@/components/day-nav";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";

export default async function StagePage({
  params,
}: {
  params: Promise<{ s: string }>;
}) {
  const { s } = await params;
  const stage = parseInt(s, 10);
  if (isNaN(stage) || stage < 1 || stage > 6) notFound();

  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { dayProgress: true },
  });
  if (!girl) redirect("/login");

  const status = getStageStatus(stage, girl.dayProgress);
  if (status === "locked") redirect("/journey");

  const days = DAYS_BY_STAGE[stage] ?? [];

  // Single-day stage → forward straight to that day
  if (days.length === 1) {
    redirect(`/day/${days[0]}`);
  }

  // Multi-day stage → render a day picker
  const name = STAGE_NAMES[stage];
  const bg = stageColorVar(stage);

  return (
    <div className="relative">
      <StickerDeco variant="day" />
      <section
      className="relative z-10 overflow-hidden border border-[rgba(229,74,98,0.18)] rounded-[28px] p-7 sm:p-9 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]"
      style={{ background: bg }}
    >
      {/* Decorative shapes */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-5 right-6 size-[60px] rounded-full bg-[var(--yellow)] border border-[rgba(229,74,98,0.18)]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-12 right-24 size-[30px] rounded-full bg-[var(--pink-hot)] border border-[rgba(229,74,98,0.18)]"
      />

      <div className="relative z-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--charcoal)] bg-white/60 border border-[rgba(229,74,98,0.18)] rounded-[100px] px-3 py-0.5 inline-block">
          Stage {stage}
        </p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          <span className="italic">{name}</span>
        </h1>
        <p className="mt-2 text-sm text-[var(--charcoal)]/80">
          {days.length} days in this stage. Pick one to open.
        </p>

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {days.map((day) => {
            const progress = girl.dayProgress.find((p) => p.day === day);
            const isDone = progress?.status === "COMPLETED";
            const isInProgress = progress?.status === "IN_PROGRESS";

            return (
              <Link
                key={day}
                href={`/day/${day}`}
                className={[
                  "block bg-[var(--cream)] border border-[rgba(229,74,98,0.18)] rounded-2xl p-5",
                  "shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] transition-all duration-150",
                  "hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
                ].join(" ")}
              >
                <span className="block font-display italic text-2xl leading-none font-medium text-[var(--charcoal)]/70">
                  {day}
                </span>
                <h3 className="mt-1 font-display text-xl font-medium leading-tight text-[var(--charcoal)]">
                  {getDayTitle(day)}
                </h3>
                <span
                  className={[
                    "mt-3 inline-flex items-center gap-1 rounded-[100px] border border-[rgba(229,74,98,0.18)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]",
                    isDone
                      ? "bg-[var(--mint)] text-[var(--charcoal)]"
                      : isInProgress
                      ? "bg-[var(--yellow)] text-[var(--charcoal)]"
                      : "bg-white text-[var(--charcoal)]",
                  ].join(" ")}
                >
                  {isDone ? "✓ Done" : isInProgress ? "In progress" : "Open"}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="mt-7 pt-5 border-t-2 border-dashed border-[var(--charcoal)]/30">
          <Link
            href="/journey"
            className="text-xs font-semibold text-[var(--charcoal)]/70 hover:text-[var(--charcoal)] underline underline-offset-4"
          >
            ← Back to journey
          </Link>
        </div>
      </div>
      </section>
    </div>
  );
}
