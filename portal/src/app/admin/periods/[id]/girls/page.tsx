import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";

export const metadata = { title: "Girls — Founders Club Admin" };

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

  const girlsBySquad = new Map<string, typeof girls>();
  for (const g of girls) {
    const key = g.slot.squad.name;
    if (!girlsBySquad.has(key)) girlsBySquad.set(key, []);
    girlsBySquad.get(key)!.push(g);
  }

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
              {girls.length} total · click a girl to see her brand, artifacts, day progress, and prompts.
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
          Array.from(girlsBySquad.entries()).map(([squadName, squadGirls]) => (
            <section
              key={squadName}
              className="bg-white rounded-lg border border-stone-200 p-6"
            >
              <h2 className="font-display text-lg font-semibold mb-3">
                {squadName} ·{" "}
                <span className="text-sm text-stone-500 font-normal">
                  {squadGirls.length} girl{squadGirls.length === 1 ? "" : "s"}
                </span>
              </h2>
              <ul className="divide-y divide-stone-100">
                {squadGirls.map((g) => {
                  const days = g.dayProgress.filter(
                    (p) => p.status === "COMPLETED"
                  ).length;
                  return (
                    <li key={g.id}>
                      <Link
                        href={`/admin/girls/${g.id}`}
                        className="flex items-center justify-between gap-3 py-2.5 hover:bg-stone-50 rounded px-2 -mx-2 transition"
                      >
                        <div className="flex items-baseline gap-3 min-w-0">
                          <span className="font-mono text-xs text-stone-500 shrink-0">
                            {String(g.displayId).padStart(3, "0")}
                          </span>
                          <span className="text-sm font-semibold truncate">
                            {g.firstName}
                            {g.lastName ? ` ${g.lastName}` : ""}
                          </span>
                          <span className="text-xs text-stone-500 hidden sm:inline">
                            · {g.slot.memberCode} · age {g.age}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-stone-500 shrink-0">
                          <span>{days}/10 days</span>
                          <span>{g._count.artifacts} artifacts</span>
                          <span className="text-stone-400">→</span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
