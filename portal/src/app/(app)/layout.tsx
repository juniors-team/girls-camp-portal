import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { RaydaBubble } from "@/components/rayda-bubble";
import { StageNav, type StageNavEntry } from "@/components/stage-nav";
import {
  JOURNEY_STAGES,
  getStageStatus,
  getCurrentStage,
  getStageGreeting,
} from "@/lib/stages";
import { LogoutButton } from "@/components/logout-button";

const CAMP_NAME = process.env.CAMP_NAME || "Founders Club";

function titleCaseSlot(memberCode: string) {
  // "AMBER-01" -> "Amber-01"
  const [squad, pos] = memberCode.split("-");
  if (!squad || !pos) return memberCode;
  return `${squad.charAt(0)}${squad.slice(1).toLowerCase()}-${pos}`;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: {
      slot: { include: { squad: true } },
      dayProgress: true,
    },
  });

  if (!girl) redirect("/login");

  // Build stage entries for the sidebar nav
  const stages: StageNavEntry[] = JOURNEY_STAGES.map((stage) => ({
    stage,
    status: getStageStatus(stage, girl.dayProgress),
  }));

  // Current stage = first non-completed (or -1 if all done)
  const currentStageNum = getCurrentStage(girl.dayProgress);
  const currentStageForNav = currentStageNum === -1 ? null : currentStageNum;

  // Split camp name for italic accent on last word
  const nameParts = CAMP_NAME.split(" ");
  const namePrimary = nameParts.slice(0, -1).join(" ");
  const nameAccent = nameParts[nameParts.length - 1];

  const paddedId = String(girl.displayId).padStart(3, "0");
  const slotLabel = titleCaseSlot(girl.slot.memberCode);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--cream)]">
      {/* Top bar — coral wordmark + identity pill */}
      <header className="bg-[var(--coral)] border-b-2 border-[var(--charcoal)]">
        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-3">
          <h1 className="font-display text-xl sm:text-2xl font-medium text-white tracking-tight">
            {namePrimary ? `${namePrimary} ` : ""}
            <span className="italic text-[var(--yellow)]">{nameAccent}</span>
          </h1>

          <div className="flex items-center gap-3">
            <div className="flex items-center bg-[var(--cream)] border-2 border-[var(--charcoal)] rounded-[100px] px-3 py-1.5 text-xs font-semibold text-[var(--charcoal)]">
              <span
                aria-hidden
                className="size-1.5 rounded-full bg-[var(--mint-deep)] mr-2"
              />
              <span className="whitespace-nowrap">
                ID {paddedId} · {slotLabel} · {girl.firstName}
              </span>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Main grid */}
      <div className="flex-1 max-w-6xl mx-auto w-full grid grid-cols-1 md:grid-cols-[240px_1fr]">
        {/* Sidebar — stages, not days */}
        <aside className="bg-[var(--cream-deep)] md:border-r-2 md:border-[var(--charcoal)] px-4 py-6">
          <StageNav stages={stages} currentStage={currentStageForNav} />
        </aside>

        {/* Content */}
        <main className="bg-[var(--cream)] px-5 py-7 sm:px-8 sm:py-8 space-y-5">
          <RaydaBubble message={getStageGreeting(currentStageNum)} />
          {children}
        </main>
      </div>
    </div>
  );
}
