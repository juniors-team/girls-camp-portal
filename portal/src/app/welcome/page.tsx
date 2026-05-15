import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { WelcomeView } from "./view";

export const metadata = { title: "Welcome — Founders Club" };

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

  // CTA points to /drop on first login (Day 0 setup), /dashboard on return.
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  const nextHref = day0Done ? "/dashboard" : "/drop";

  return (
    <WelcomeView
      founderName={girl.firstName}
      squadName={girl.slot.squad.name}
      nextHref={nextHref}
    />
  );
}
