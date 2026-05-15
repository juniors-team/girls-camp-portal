import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import {
  getActivePeriod,
  getPeriodStatus,
  PERIOD_STATUS_LABEL,
  type PeriodStatus,
} from "@/lib/periods";

const DAY_LABEL: Record<string, string> = {
  SUN: "Sun",
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
};

function formatActiveDays(json: string): string {
  try {
    const arr = JSON.parse(json) as string[];
    if (!Array.isArray(arr) || arr.length === 0) return "—";
    return arr.map((d) => DAY_LABEL[d] ?? d).join(" · ");
  } catch {
    return "—";
  }
}

function formatDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toISOString().slice(0, 10);
}

function statusClasses(status: PeriodStatus): string {
  switch (status) {
    case "active":
      return "border-emerald-700 bg-emerald-50 text-emerald-800";
    case "upcoming":
      return "border-amber-700 bg-amber-50 text-amber-800";
    case "ended":
      return "border-stone-500 bg-stone-100 text-stone-700";
  }
}

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session || session.userType !== "admin") redirect("/admin/login");

  const [activePeriod, allPeriods, girlCount, slotCount, squadCount, completedCount] =
    await Promise.all([
      getActivePeriod(prisma),
      prisma.campPeriod.findMany({
        orderBy: { startDate: "desc" },
        include: {
          _count: { select: { girls: true } },
        },
      }),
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
            <h1 className="font-display text-xl font-semibold">
              Founders Club — Admin
            </h1>
            <p className="text-xs text-stone-500">
              {activePeriod
                ? `Active today: ${activePeriod.name}`
                : "No period is running today."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/settings"
              className="inline-flex items-center rounded-full border-2 border-stone-300 bg-white text-xs font-semibold text-stone-700 px-3 py-1.5 hover:bg-stone-50 transition"
            >
              ⚙ Settings
            </Link>
            <LogoutButton variant="dark" />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Quick stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Squads" value={squadCount} />
          <Stat label="Slots" value={slotCount} />
          <Stat label="Girls (all periods)" value={girlCount} />
          <Stat label="Days completed" value={completedCount} />
        </section>

        {/* Active period detail */}
        {activePeriod ? (
          <section className="bg-white rounded-lg border border-stone-200 p-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                  Active period
                </p>
                <h2 className="font-display text-2xl font-semibold mt-1">
                  {activePeriod.name}
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.12em] ${statusClasses(
                  "active"
                )}`}
              >
                <span className="size-1.5 rounded-full bg-emerald-600" />
                Live
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-y-2 gap-x-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-500">
                  Dates
                </dt>
                <dd className="mt-0.5 font-medium">
                  {formatDate(activePeriod.startDate)} → {formatDate(activePeriod.endDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-500">
                  Active days
                </dt>
                <dd className="mt-0.5 font-medium">
                  {formatActiveDays(activePeriod.activeDays)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-500">
                  Daily window
                </dt>
                <dd className="mt-0.5 font-medium">
                  {activePeriod.startTime} – {activePeriod.endTime}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-500">
                  Created
                </dt>
                <dd className="mt-0.5 font-medium">
                  {formatDate(activePeriod.createdAt)}
                </dd>
              </div>
            </dl>
            <Link
              href={`/admin/periods/${activePeriod.id}/edit`}
              className="inline-block mt-4 text-xs font-semibold text-stone-700 underline underline-offset-2 hover:text-stone-900"
            >
              Edit active period →
            </Link>
          </section>
        ) : (
          <section className="bg-amber-50 border border-amber-300 rounded-lg p-6">
            <h2 className="font-display text-lg font-semibold text-amber-900">
              No period is running today
            </h2>
            <p className="mt-1 text-sm text-amber-800">
              Today&apos;s date doesn&apos;t fall inside any saved period.
              Create one to let girls log in.
            </p>
            <Link
              href="/admin/periods/new"
              className="inline-flex items-center gap-1.5 mt-3 rounded-full bg-amber-900 text-white text-sm font-semibold px-3.5 py-1.5 hover:bg-amber-800 transition"
            >
              + Create a period
            </Link>
          </section>
        )}

        {/* All periods */}
        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Periods</h2>
            <Link
              href="/admin/periods/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 text-white text-sm font-semibold px-3.5 py-1.5 hover:bg-stone-800 transition"
            >
              + New period
            </Link>
          </div>
          <p className="mt-1 text-sm text-stone-600">
            {allPeriods.length} period{allPeriods.length === 1 ? "" : "s"} on
            record. Status is derived from each period&apos;s dates.
          </p>

          {allPeriods.length === 0 ? (
            <p className="mt-4 italic text-sm text-stone-500">
              No periods yet — click <b>+ New period</b> to create one.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-stone-100">
              {allPeriods.map((p) => {
                const status = getPeriodStatus(p);
                return (
                  <li
                    key={p.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate flex items-center gap-2">
                        <span>{p.name}</span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${statusClasses(
                            status
                          )}`}
                        >
                          {PERIOD_STATUS_LABEL[status]}
                        </span>
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {formatDate(p.startDate)} → {formatDate(p.endDate)} ·{" "}
                        {formatActiveDays(p.activeDays)} · {p.startTime}–{p.endTime} ·{" "}
                        {p._count.girls} girl{p._count.girls === 1 ? "" : "s"}
                      </p>
                    </div>
                    <Link
                      href={`/admin/periods/${p.id}/edit`}
                      className="flex-shrink-0 inline-flex items-center rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 px-3 py-1.5 hover:bg-stone-50 transition"
                    >
                      Edit
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Quick link to per-girl admin view */}
        {activePeriod ? (
          <section className="bg-white rounded-lg border border-stone-200 p-6">
            <h2 className="font-display text-lg font-semibold">Girl directory</h2>
            <p className="mt-1 text-sm text-stone-600">
              Open a girl&apos;s record to see her brand, artifacts, day
              progress, and prompts.
            </p>
            <Link
              href={`/admin/periods/${activePeriod.id}/girls`}
              className="inline-block mt-3 text-sm font-semibold text-stone-900 underline underline-offset-2"
            >
              Browse girls in this period →
            </Link>
          </section>
        ) : null}

        {/* Build status — kept as reference */}
        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">Build status</h2>
          <ul className="mt-3 space-y-1 text-sm text-stone-700">
            <li>✓ Phase 0: Scaffold + dependencies</li>
            <li>✓ Phase 1: Schema + seed</li>
            <li>✓ Phase 2: Auth (girl + admin login + middleware)</li>
            <li>✓ Phase 3: App shell + Rayda + day nav</li>
            <li>✓ Onboarding: Squad Code → Pick Name → Welcome → Drop → Dashboard</li>
            <li>✓ Admin: date-driven periods, squad leads, roster edit, per-girl view</li>
            <li className="text-stone-400">
              … Phase 4: Prompt Builder pattern (next)
            </li>
            <li className="text-stone-400">… Phase 5: Day 1 end-to-end</li>
            <li className="text-stone-400">
              … Phases 6–9: Polish, Days 2–9, admin tools, hardening
            </li>
          </ul>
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
