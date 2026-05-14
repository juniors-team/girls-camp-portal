import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getDayTitle } from "@/components/day-nav";

export default async function Dashboard() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: {
      slot: { include: { squad: true } },
      brand: true,
      artifacts: true,
      dayProgress: true,
    },
  });
  if (!girl) redirect("/login");

  // Find current day
  const completedDays = girl.dayProgress.filter((p) => p.status === "COMPLETED").length;
  const currentDay = Math.min(completedDays, 9);

  return (
    <div className="space-y-6">
      {/* Today's mission card */}
      <section className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
          Today
        </p>
        <h2 className="font-display text-3xl font-semibold mt-1">
          Day {currentDay} · {getDayTitle(currentDay)}
        </h2>
        <p className="text-stone-600 mt-2">
          {currentDay === 0
            ? "Pick up your tote, meet your squad, take your founder photo."
            : "Your day's work waits inside."}
        </p>
        <Link
          href={`/day/${currentDay}`}
          className="inline-flex items-center gap-2 mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 transition"
        >
          Open Day {currentDay} →
        </Link>
      </section>

      {/* Brand snapshot */}
      <section className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
          Your brand
        </p>
        <h3 className="font-display text-xl font-semibold mt-1">
          {girl.brand?.name ?? "Not named yet"}
        </h3>
        {girl.brand?.description ? (
          <p className="text-stone-600 mt-1 text-sm">{girl.brand.description}</p>
        ) : (
          <p className="text-stone-400 mt-1 text-sm italic">
            You'll name your brand on Day 1.
          </p>
        )}
        <Link
          href="/brand"
          className="inline-block mt-3 text-sm text-stone-700 underline hover:text-stone-900"
        >
          See your full brand kit →
        </Link>
      </section>

      {/* Progress */}
      <section className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
          9-Day progress
        </p>
        <div className="mt-3 flex gap-1.5">
          {Array.from({ length: 10 }).map((_, day) => {
            const progress = girl.dayProgress.find((p) => p.day === day);
            const isDone = progress?.status === "COMPLETED";
            const isInProgress = progress?.status === "IN_PROGRESS";
            return (
              <div
                key={day}
                className={[
                  "flex-1 h-2 rounded-full",
                  isDone ? "bg-emerald-500" : isInProgress ? "bg-amber-400" : "bg-stone-200",
                ].join(" ")}
                title={`Day ${day}: ${progress?.status ?? "NOT_STARTED"}`}
              />
            );
          })}
        </div>
        <p className="text-xs text-stone-500 mt-2">
          {completedDays} of 10 days complete
        </p>
      </section>
    </div>
  );
}
