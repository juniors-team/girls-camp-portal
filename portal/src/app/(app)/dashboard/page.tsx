import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { StageBox } from "@/components/stage-box";
import { JOURNEY_STAGES, getStageStatus } from "@/lib/stages";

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
      brand: true,
      dayProgress: true,
    },
  });
  if (!girl) redirect("/login");

  // Onboarding gate — Day 0 must be done before the journey grid renders.
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/welcome");

  const stageStatuses = JOURNEY_STAGES.map((s) => ({
    stage: s,
    status: getStageStatus(s, girl.dayProgress),
  }));
  const completedStages = stageStatuses.filter(
    (s) => s.status === "completed"
  ).length;

  return (
    <div className="relative space-y-7">
      {/* Decorative sticker dots scattered around the journey area */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-2 right-8 size-3 rounded-full bg-[var(--yellow)] border-2 border-[var(--charcoal)] hidden sm:block"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-24 -right-2 size-2.5 rounded-full bg-[var(--pink-hot)] border-2 border-[var(--charcoal)] hidden lg:block"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -left-2 top-44 size-2.5 rounded-full bg-[var(--mint)] border-2 border-[var(--charcoal)] hidden lg:block"
      />

      {/* Heading block — eyebrow + handwritten instruction */}
      <header>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
          Your founder journey
        </h2>
        <p
          className="mt-1.5 text-[15px] text-[var(--brown)] leading-snug max-w-md"
          style={{ fontFamily: "var(--font-hand)" }}
        >
          Tap a stage to begin. Locked ones{" "}
          <i style={{ color: "var(--coral)", fontStyle: "italic" }}>unlock</i>{" "}
          as you finish the one before.
        </p>
      </header>

      {/* 6-stage grid — slight per-tile wobble drives the hand-placed feel */}
      <div className="stage-wobble grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {stageStatuses.map(({ stage, status }) => (
          <StageBox key={stage} stage={stage} status={status} />
        ))}
      </div>

      {/* A tiny "you are here" pointer near the active stage — only visible
          on desktop where the grid is roomy enough for it to read */}
      {completedStages === 0 && (
        <p
          aria-hidden
          className="hidden lg:block absolute left-2 top-[330px] text-base text-[var(--coral)] -rotate-6 select-none pointer-events-none"
          style={{ fontFamily: "var(--font-script)" }}
        >
          start here ✦
        </p>
      )}

      {/* Brand snapshot — pink-soft card */}
      <section className="bg-[var(--pink-soft)] border-2 border-[var(--charcoal)] rounded-[22px] p-5 sm:p-6 shadow-[4px_4px_0_var(--charcoal)] flex gap-5 items-center relative overflow-hidden">
        {/* Faint sticker corner */}
        <span
          aria-hidden
          className="pointer-events-none absolute -top-3 -right-3 size-12 rounded-full bg-[var(--yellow)] border-2 border-[var(--charcoal)] opacity-50"
        />
        <div
          aria-hidden
          className="size-[72px] shrink-0 rounded-2xl bg-[var(--cream)] border-2 border-[var(--charcoal)] flex items-center justify-center font-display italic text-[28px] text-[var(--pink-deep)] relative z-10"
        >
          {brandInitials(girl.brand?.name)}
        </div>
        <div className="min-w-0 relative z-10">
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
            <p
              className="mt-1 text-[14px] text-[var(--brown)]/90"
              style={{ fontFamily: "var(--font-hand)" }}
            >
              You&apos;ll name your brand in Stage 1.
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

      {/* Progress footer — small dot accents */}
      <p className="flex items-center justify-center gap-2 text-xs font-semibold text-[var(--brown)]">
        <span
          aria-hidden
          className="size-1 rounded-full bg-[var(--coral)]"
        />
        {completedStages} of 6 stages complete
        <span
          aria-hidden
          className="size-1 rounded-full bg-[var(--coral)]"
        />
      </p>
    </div>
  );
}
