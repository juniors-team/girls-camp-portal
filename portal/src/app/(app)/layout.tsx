import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { RaydaAvatar } from "@/components/rayda-avatar";
import { DayNav, getDayTitle, type DayInfo, type DayStatus } from "@/components/day-nav";
import { LogoutButton } from "@/components/logout-button";

const CAMP_NAME = process.env.CAMP_NAME || "Founders Club";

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
    else if (day === 0 || girl.dayProgress.some((p) => p.day === day - 1 && p.status === "COMPLETED")) {
      status = "available";
    }
    return { day, title: getDayTitle(day), status };
  });

  // Current day = first non-completed available day
  const currentDay = days.find((d) => d.status !== "completed" && d.status !== "locked")?.day ?? null;

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Top bar */}
      <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-semibold">{CAMP_NAME}</h1>
            <p className="text-xs text-stone-500">
              ID {String(girl.displayId).padStart(3, "0")} · {girl.slot.memberCode} · {girl.firstName}
            </p>
          </div>
          <LogoutButton />
        </div>
      </header>

      {/* Main grid */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 py-6 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="space-y-6">
          <DayNav days={days} currentDay={currentDay} />
        </aside>

        {/* Content */}
        <main className="space-y-6">
          <RaydaAvatar
            greeting={
              currentDay === null
                ? "Khalas — every day's done. Look at you, founder."
                : currentDay === 0
                ? "Welcome to camp. Day 0 is your photo and your kit pickup."
                : `Today is Day ${currentDay}. ${getDayTitle(currentDay)}.`
            }
            size="md"
          />
          {children}
        </main>
      </div>
    </div>
  );
}
