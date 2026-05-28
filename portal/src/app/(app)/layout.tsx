import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { RaydaProvider } from "@/components/rayda-context";
import { getCurrentStage, getStageGreeting } from "@/lib/stages";
import { LogoutButton } from "@/components/logout-button";
import { CursorSparkles } from "@/components/cursor-sparkles/CursorSparkles";
import { GirlsCampLogo } from "@/components/girls-camp-logo/GirlsCampLogo";

const CAMP_NAME = process.env.CAMP_NAME || "Girls Camp";

function titleCaseSlot(memberCode: string) {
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

  const currentStageNum = getCurrentStage(girl.dayProgress);

  const nameParts = CAMP_NAME.split(" ");
  const namePrimary = nameParts.slice(0, -1).join(" ");
  const nameAccent = nameParts[nameParts.length - 1];

  const paddedId = String(girl.displayId).padStart(3, "0");
  const slotLabel = titleCaseSlot(girl.slot.memberCode);

  return (
    <div className="min-h-dvh flex flex-col">
      <CursorSparkles />
      {/* Soft pink-bubblegum header — no heavy coral bar, no chunky charcoal border */}
      <header
        style={{
          background:
            "linear-gradient(180deg, var(--pink-bubblegum) 0%, var(--pink-cotton) 100%)",
          borderBottom: "1.5px solid rgba(229, 74, 98, 0.18)",
        }}
      >
        <div className="max-w-4xl mx-auto px-5 py-4 flex items-center justify-between gap-3">
          <GirlsCampLogo color="var(--charcoal)" size="sm" tight />
          {/* hidden but kept for screen readers / metadata-driven changes */}
          <span className="sr-only">
            {namePrimary} {nameAccent}
          </span>

          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white/85 backdrop-blur-sm border border-[rgba(229,74,98,0.18)] rounded-[100px] px-3 py-1.5 text-xs font-semibold text-[var(--charcoal)] shadow-[0_2px_6px_rgba(229,74,98,0.12)]">
              <span
                aria-hidden
                className="size-1.5 rounded-full bg-[var(--mint-deep)] mr-2"
              />
              <span className="whitespace-nowrap">
                ID {paddedId} · {slotLabel} · {girl.firstName}
              </span>
            </div>
            <LogoutButton variant="dark" />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-4xl mx-auto w-full px-5 py-7 sm:px-8 sm:py-8 space-y-5 relative">
          <RaydaProvider defaultMessage={getStageGreeting(currentStageNum)}>
            {children}
          </RaydaProvider>
        </div>
      </main>
    </div>
  );
}
