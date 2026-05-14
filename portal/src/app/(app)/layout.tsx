import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { RaydaBubble } from "@/components/rayda-bubble";
import {
  DayNav,
  getDayTitle,
  getDayGreeting,
  type DayInfo,
  type DayStatus,
} from "@/components/day-nav";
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

  // Build day status list (0-9)
  const days: DayInfo[] = Array.from({ length: 10 }, (_, day) => {
    const progress = girl.dayProgress.find((p) => p.day === day);
    let status: DayStatus = "locked";
    if (progress?.status === "COMPLETED") status = "completed";
    else if (progress?.status === "IN_PROGRESS") status = "in_progress";
    else if (
      day === 0 ||
      girl.dayProgress.some((p) => p.day === day - 1 && p.status === "COMPLETED")
    ) {
      status = "available";
    }
    return { day, title: getDayTitle(day), status };
  });

  // Current day = first non-completed available day
  const currentDay =
    days.find((d) => d.status !== "completed" && d.status !== "locked")?.day ?? null;

  // Split camp name for the italic accent on the last word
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
        {/* Sidebar */}
        <aside className="bg-[var(--cream-deep)] md:border-r-2 md:border-[var(--charcoal)] px-4 py-6">
          <DayNav days={days} currentDay={currentDay} />
        </aside>

        {/* Content */}
        <main className="bg-[var(--cream)] px-5 py-7 sm:px-8 sm:py-8 space-y-5">
          <RaydaBubble message={getDayGreeting(currentDay)} />
          {children}
        </main>
      </div>
    </div>
  );
}
