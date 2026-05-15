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
    <div className="space-y-7">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
        Your founder journey
      </h2>

      {/* 6-stage grid — 1-col mobile, 2-col tablet, 3-col desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {stageStatuses.map(({ stage, status }) => (
          <StageBox key={stage} stage={stage} status={status} />
        ))}
      </div>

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

      {/* Progress text */}
      <p className="text-center text-xs font-semibold text-[var(--brown)]">
        {completedStages} of 6 stages complete
      </p>
    </div>
  );
}
