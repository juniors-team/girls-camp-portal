import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getDayTitle } from "@/components/day-nav";
import { PillButton } from "@/components/pill-button";

function brandInitials(name: string | null | undefined) {
  if (!name) return "·";
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "·";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default async function Dashboard() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: {
      slot: { include: { squad: true } },
      brand: true,
      artifacts: true,
      dayProgress: true,
    },
  });
  if (!girl) redirect("/login");

  // Current day = first non-completed available day
  const completedDays = girl.dayProgress.filter((p) => p.status === "COMPLETED").length;
  const currentDay = Math.min(completedDays, 9);

  return (
    <div className="space-y-5">
      {/* Today's mission — coral hero card */}
      <section className="relative overflow-hidden bg-[var(--coral)] text-white border-2 border-[var(--charcoal)] rounded-[22px] p-7 shadow-[5px_5px_0_var(--charcoal)]">
        {/* Decorative yellow circle */}
        <span
          aria-hidden
          className="pointer-events-none absolute -top-5 -right-5 size-[140px] rounded-full bg-[var(--yellow)] opacity-30"
        />
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--yellow)]">
          Today
        </p>
        <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight">
          Day {currentDay} ·{" "}
          <span className="italic text-[var(--yellow)]">{getDayTitle(currentDay)}</span>
        </h2>
        <p className="mt-2 text-sm sm:text-base text-white/90 max-w-md">
          {currentDay === 0
            ? "Pick up your tote, meet your squad, take your founder photo."
            : "Your day's work waits inside."}
        </p>
        <div className="relative z-10 mt-5">
          <PillButton href={`/day/${currentDay}`} variant="secondary" size="md">
            Open Day {currentDay} →
          </PillButton>
        </div>
      </section>

      {/* Brand snapshot — pink-soft card */}
      <section className="bg-[var(--pink-soft)] border-2 border-[var(--charcoal)] rounded-[22px] p-5 sm:p-6 shadow-[4px_4px_0_var(--charcoal)] flex gap-5 items-center">
        <div
          aria-hidden
          className="size-[72px] shrink-0 rounded-2xl bg-[var(--cream)] border-2 border-[var(--charcoal)] flex items-center justify-center font-display italic text-[28px] text-[var(--pink-deep)]"
        >
          {brandInitials(girl.brand?.name)}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--pink-deep)]">
            Your brand
          </p>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-medium leading-none text-[var(--charcoal)]">
            {girl.brand?.name ?? "Not named yet"}
          </h3>
          {girl.brand?.description ? (
            <p className="mt-1 text-[13px] text-[var(--brown)]">
              {girl.brand.description}
            </p>
          ) : (
            <p className="mt-1 text-[13px] italic text-[var(--brown)]/80">
              You&apos;ll name your brand on Day 1.
            </p>
          )}
          <Link
            href="/brand"
            className="mt-2 inline-block text-xs font-semibold text-[var(--pink-deep)] underline underline-offset-4"
          >
            See your brand kit →
          </Link>
        </div>
      </section>

      {/* 9-day progress — cream-deep card */}
      <section className="bg-[var(--cream-deep)] border-2 border-[var(--charcoal)] rounded-[22px] px-6 py-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
          9-day progress · {completedDays} of 10
        </p>
        <div className="mt-2.5 flex gap-1">
          {Array.from({ length: 10 }).map((_, day) => {
            const progress = girl.dayProgress.find((p) => p.day === day);
            const isDone = progress?.status === "COMPLETED";
            const isCurrent = !isDone && day === currentDay;
            return (
              <div
                key={day}
                aria-label={`Day ${day}: ${progress?.status ?? "NOT_STARTED"}`}
                className={[
                  "flex-1 h-2.5 rounded-[4px] border border-[var(--charcoal)]",
                  isDone
                    ? "bg-[var(--mint-deep)]"
                    : isCurrent
                    ? "bg-[var(--yellow)]"
                    : "bg-[var(--charcoal)]/10",
                ].join(" ")}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
