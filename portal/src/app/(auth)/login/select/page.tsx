import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { GirlPicker } from "./picker";

type SP = Promise<{ squad?: string }>;

export default async function SelectGirl({ searchParams }: { searchParams: SP }) {
  const params = await searchParams;
  const rawSquad = params.squad?.trim();
  if (!rawSquad) redirect("/login");

  // Case-insensitive squad lookup. SQLite/libSQL Prisma doesn't support
  // mode: "insensitive", so fetch the small squad list and filter in JS.
  const allSquads = await prisma.squad.findMany();
  const squad = allSquads.find((s) => s.name.toLowerCase() === rawSquad.toLowerCase());
  if (!squad) redirect("/login");

  const activePeriod = await prisma.campPeriod.findFirst({
    where: { isActive: true },
  });
  if (!activePeriod) redirect("/login");

  const girls = await prisma.girl.findMany({
    where: {
      slot: { squadId: squad.id },
      periodId: activePeriod.id,
    },
    orderBy: [{ firstName: "asc" }, { displayId: "asc" }],
    select: {
      id: true,
      firstName: true,
      age: true,
      displayId: true,
    },
  });

  if (girls.length === 0) redirect("/login");

  return (
    <main className="min-h-dvh bg-[var(--pink-soft)] p-4 sm:p-6 relative overflow-hidden">
      {/* Decorative shapes */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-12 -right-10 size-[180px] rounded-full bg-[var(--yellow)] opacity-50"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-8 size-[160px] rounded-full bg-[var(--coral)] opacity-40"
      />

      <div className="relative z-10 max-w-3xl mx-auto">
        <div className="bg-[var(--cream)] border-2 border-[var(--charcoal)] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_var(--charcoal)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
            Step 2 of 2
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
            You&apos;re in <span className="italic text-[var(--coral)]">{squad.name}</span>. Tap your name.
          </h1>
          <p className="mt-2 text-sm text-[var(--brown)]">
            {girls.length} founder{girls.length === 1 ? "" : "s"} in this squad.
          </p>

          <div className="mt-6">
            <GirlPicker girls={girls} squadName={squad.name} />
          </div>

          <div className="mt-6 pt-5 border-t-2 border-dashed border-[var(--charcoal)]/30 text-center">
            <Link
              href="/login"
              className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
            >
              ← Wrong squad? Go back
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
