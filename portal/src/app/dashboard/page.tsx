import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  STAGE_BY_DAY,
  STAGE_NAMES,
  DAY_TAGLINES,
  getCurrentDay,
} from "@/lib/stages";
import { DashboardView } from "./view";

export const dynamic = "force-dynamic";

export const metadata = { title: "Welcome — Founders Club" };

function titleCaseSlot(memberCode: string) {
  const [squad, pos] = memberCode.split("-");
  if (!squad || !pos) return memberCode;
  return `${squad.charAt(0)}${squad.slice(1).toLowerCase()}-${pos}`;
}

export default async function DashboardPage() {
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

  // Day 0 must be done before the journey welcome is reachable.
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");

  const currentDay = getCurrentDay(girl.dayProgress);
  const currentStage = STAGE_BY_DAY[currentDay] ?? 1;
  const allDone = currentDay === 9 &&
    girl.dayProgress.find((p) => p.day === 9)?.status === "COMPLETED";

  // First post-Drop visit = Day 0 done but nothing on Day 1+ touched yet.
  // Use "Welcome to camp," instead of "Back at it,".
  const isFirstVisit = !girl.dayProgress.some(
    (p) => p.day >= 1 && p.status !== "NOT_STARTED"
  );

  return (
    <DashboardView
      founderName={girl.firstName}
      founderId={String(girl.displayId).padStart(3, "0")}
      slotLabel={titleCaseSlot(girl.slot.memberCode)}
      photoUrl={girl.photoUrl ?? null}
      currentDay={currentDay}
      currentStageName={STAGE_NAMES[currentStage] ?? ""}
      dayTagline={DAY_TAGLINES[currentDay] ?? ""}
      allDone={allDone}
      isFirstVisit={isFirstVisit}
    />
  );
}
