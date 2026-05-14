import { getDayTitle } from "@/components/day-nav";
import { notFound } from "next/navigation";

export default async function DayPage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const day = parseInt(n, 10);
  if (isNaN(day) || day < 0 || day > 9) notFound();

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
          Day {day}
        </p>
        <h2 className="font-display text-3xl font-semibold mt-1">
          {getDayTitle(day)}
        </h2>
        <p className="text-stone-500 mt-4 italic">
          Day {day} flow coming in Phase {day === 1 ? "5" : "7"}.
        </p>
        <div className="mt-4 grid grid-cols-5 gap-2 text-xs">
          {["Hook", "Context", "Build", "Share", "Reflect"].map((phase) => (
            <div
              key={phase}
              className="rounded-lg border border-dashed border-stone-300 p-3 text-center text-stone-500"
            >
              {phase}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
