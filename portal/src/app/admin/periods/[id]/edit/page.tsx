import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { EditPeriodForm, type ExistingSquadInitial } from "./form";

export const metadata = { title: "Edit period — Girls Camp Admin" };

const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
type DayCode = (typeof DAY_CODES)[number];

function isValidDayCode(s: string): s is DayCode {
  return (DAY_CODES as readonly string[]).includes(s);
}

function parseActiveDays(days: unknown): DayCode[] {
  if (!Array.isArray(days)) return [];
  return days.filter((d): d is DayCode => typeof d === "string" && isValidDayCode(d));
}

export default async function EditPeriodPage({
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
      periodSquads: {
        include: {
          squad: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!period) notFound();

  // For each squad in this period, fetch its girls in this period
  const squadGirls = await Promise.all(
    period.periodSquads.map(async (ps) => {
      const girls = await prisma.girl.findMany({
        where: {
          periodId: period.id,
          slot: { squadId: ps.squadId },
        },
        orderBy: { displayId: "asc" },
        select: {
          id: true,
          displayId: true,
          firstName: true,
          lastName: true,
        },
      });
      return { periodSquadId: ps.id, girls };
    })
  );

  const girlsByPeriodSquadId = Object.fromEntries(
    squadGirls.map((g) => [g.periodSquadId, g.girls])
  );

  const existingSquads: ExistingSquadInitial[] = period.periodSquads.map((ps) => ({
    periodSquadId: ps.id,
    squadId: ps.squadId,
    squadName: ps.squad.name,
    leadName: ps.leadName ?? "",
    leadPhotoUrl: ps.leadPhotoUrl ?? null,
    createsEmail: ps.createsEmail,
    girls: girlsByPeriodSquadId[ps.id] ?? [],
  }));

  const initial = {
    name: period.name,
    startDate: period.startDate.toISOString().slice(0, 10),
    endDate: period.endDate.toISOString().slice(0, 10),
    activeDays: parseActiveDays(period.activeDays),
    startTime: period.startTime,
    endTime: period.endTime,
  };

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
              Edit period
            </h1>
            <p className="text-xs text-stone-500">{period.name}</p>
          </div>
          <LogoutButton variant="dark" />
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <EditPeriodForm
          periodId={period.id}
          initial={initial}
          existingSquads={existingSquads}
        />
      </div>
    </main>
  );
}
