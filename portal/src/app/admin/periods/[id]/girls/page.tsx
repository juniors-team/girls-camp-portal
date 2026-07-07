import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { Roster, type RosterSquad } from "./roster";

export const metadata = { title: "Girls — Girls Camp Admin" };

export default async function PeriodGirlsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || session.userType !== "admin") redirect("/admin/login");

  const { id } = await params;

  const period = await prisma.campPeriod.findUnique({
    where: { id },
    include: {
      periodSquads: { include: { squad: true } },
    },
  });
  if (!period) notFound();

  const girls = await prisma.girl.findMany({
    where: { periodId: period.id },
    include: {
      slot: { include: { squad: true } },
      dayProgress: true,
      _count: { select: { artifacts: true, promptHistory: true } },
    },
    orderBy: { displayId: "asc" },
  });

  const girlsBySquad = new Map<string, RosterSquad>();
  for (const g of girls) {
    const key = g.slot.squad.name;
    if (!girlsBySquad.has(key)) {
      girlsBySquad.set(key, { squadName: key, girls: [] });
    }
    girlsBySquad.get(key)!.girls.push({
      id: g.id,
      displayId: g.displayId,
      firstName: g.firstName,
      lastName: g.lastName,
      memberCode: g.slot.memberCode,
      age: g.age,
      daysCompleted: g.dayProgress.filter((p) => p.status === "COMPLETED")
        .length,
      artifacts: g._count.artifacts,
    });
  }
  const squads: RosterSquad[] = Array.from(girlsBySquad.values());

  return (
    <main className="min-h-dvh bg-stone-100">
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <Link
              href="/admin"
              className="text-xs text-stone-500 hover:text-stone-900 underline underline-offset-2"
            >
              ← Admin
            </Link>
            <h1 className="font-display text-xl font-semibold mt-1">
              Girls in {period.name}
            </h1>
            <p className="text-xs text-stone-500">
              {girls.length} total · click a girl to see her work, or{" "}
              <b>Select</b> to remove several at once.
            </p>
          </div>
          <LogoutButton variant="dark" />
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {girls.length === 0 ? (
          <p className="text-sm italic text-stone-500">
            No girls in this period yet. Add some via{" "}
            <Link
              href={`/admin/periods/${period.id}/edit`}
              className="underline text-stone-700"
            >
              Edit period
            </Link>
            .
          </p>
        ) : (
          <Roster periodId={period.id} squads={squads} />
        )}
      </div>
    </main>
  );
}
