import { getDayTitle } from "@/components/day-nav";
import { PhasePillRow } from "@/components/phase-pill-row";
import { notFound, redirect } from "next/navigation";

export default async function DayPage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const day = parseInt(n, 10);
  if (isNaN(day) || day < 0 || day > 9) notFound();
  // Day 0 has its own dedicated route (/drop) with the photo + team flow.
  if (day === 0) redirect("/drop");

  return (
    <section className="relative overflow-hidden bg-[var(--sky)] border-2 border-[var(--charcoal)] rounded-[28px] p-7 sm:p-9 shadow-[4px_4px_0_var(--charcoal)]">
      {/* Decorative shapes — sticker pack energy */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-5 right-6 size-[60px] rounded-full bg-[var(--yellow)] border-2 border-[var(--charcoal)]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-12 right-24 size-[30px] rounded-full bg-[var(--pink-hot)] border-2 border-[var(--charcoal)]"
      />

      <div className="relative z-10 max-w-xl">
        <PhasePillRow active="Hook" />

        <p className="mt-5 inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--charcoal)] bg-[var(--yellow)] border-2 border-[var(--charcoal)] rounded-[100px] px-3 py-0.5">
          Day {day}
        </p>

        <h2 className="mt-3 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          <span className="italic text-[var(--coral)]">{getDayTitle(day)}</span>
        </h2>

        <p className="mt-4 text-sm text-[var(--brown)] italic">
          Day {day} flow coming in Phase {day === 1 ? "5" : "7"}.
        </p>
      </div>
    </section>
  );
}
