import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session || session.userType !== "admin") redirect("/admin/login");

  const [periodCount, activePeriod, girlCount, slotCount, squadCount, completedCount] =
    await Promise.all([
      prisma.campPeriod.count(),
      prisma.campPeriod.findFirst({ where: { isActive: true } }),
      prisma.girl.count(),
      prisma.slot.count(),
      prisma.squad.count(),
      prisma.dayProgress.count({ where: { status: "COMPLETED" } }),
    ]);

  return (
    <main className="min-h-dvh bg-stone-100">
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-semibold">Founders Club — Admin</h1>
            <p className="text-xs text-stone-500">
              {activePeriod ? `Active: ${activePeriod.name}` : "No active period"}
            </p>
          </div>
          <LogoutButton variant="dark" />
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Squads" value={squadCount} />
          <Stat label="Slots" value={slotCount} />
          <Stat label="Girls (active)" value={girlCount} />
          <Stat label="Days completed" value={completedCount} />
        </section>

        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">Build status</h2>
          <ul className="mt-3 space-y-1 text-sm text-stone-700">
            <li>✓ Phase 0: Scaffold + dependencies</li>
            <li>✓ Phase 1: Schema + seed (period/slot model)</li>
            <li>✓ Phase 2: Auth (girl + admin login + middleware)</li>
            <li>✓ Phase 3: App shell + Rayda avatar + day nav</li>
            <li className="text-stone-400">… Phase 4: Prompt Builder pattern (next)</li>
            <li className="text-stone-400">… Phase 5: Day 1 end-to-end</li>
            <li className="text-stone-400">… Phases 6–9: Polish, Days 2–9, admin tools, hardening</li>
          </ul>
        </section>

        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">Periods</h2>
          <p className="text-sm text-stone-600 mt-1">
            {periodCount} period{periodCount === 1 ? "" : "s"} on record. New period creator coming in Phase 8.
          </p>
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-lg border border-stone-200 p-4">
      <p className="text-xs uppercase tracking-wider text-stone-500">{label}</p>
      <p className="font-display text-3xl font-semibold mt-1">{value}</p>
    </div>
  );
}
