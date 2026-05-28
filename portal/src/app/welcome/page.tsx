import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { WelcomeView } from "./view";
import { displaySquadName } from "@/lib/types";

export const metadata = { title: "Welcome — Girls Camp" };
export const dynamic = "force-dynamic";

/**
 * /welcome — the "Ahlan, <name>" splash shown ONLY on returning logins
 * (after Day 0 is done). First-ever logins skip this and go straight to
 * /drop. The "tap to begin" CTA forwards into /dashboard.
 */
export default async function Welcome() {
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

  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  // First-ever login (Day 0 not done yet): skip the splash, go set up.
  if (!day0Done) redirect("/drop");

  return (
    <WelcomeView
      founderName={girl.firstName}
      squadName={displaySquadName(girl.slot.squad.name)}
      nextHref="/dashboard"
    />
  );
}
