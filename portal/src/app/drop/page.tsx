import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { DropView } from "./view";
import { displaySquadName } from "@/lib/types";

export const metadata = { title: "The Drop — Girls Camp" };

function titleCaseSlot(memberCode: string) {
  const [squad, pos] = memberCode.split("-");
  if (!squad || !pos) return memberCode;
  return `${squad.charAt(0)}${squad.slice(1).toLowerCase()}-${pos}`;
}

export default async function Drop() {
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

  // If Day 0 already done, skip back to dashboard. The Drop is one-time.
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (day0Done) redirect("/dashboard");

  // Look up the squad lead for this girl's squad in her period.
  const periodSquad = await prisma.periodSquad.findUnique({
    where: {
      periodId_squadId: {
        periodId: girl.periodId,
        squadId: girl.slot.squadId,
      },
    },
    select: { leadName: true, leadPhotoUrl: true },
  });

  return (
    <DropView
      founderName={girl.firstName}
      founderId={girl.displayId}
      squadName={displaySquadName(girl.slot.squad.name)}
      slotLabel={titleCaseSlot(girl.slot.memberCode)}
      squadLead={periodSquad?.leadName ?? "Your squad lead"}
      squadLeadPhotoUrl={periodSquad?.leadPhotoUrl ?? null}
      initialPhotoUrl={girl.photoUrl ?? null}
      initialAge={girl.age ?? null}
    />
  );
}
