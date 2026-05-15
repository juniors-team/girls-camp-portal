import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { getPeriodStatus, PERIOD_STATUS_LABEL } from "@/lib/periods";
import { getDayTitle } from "@/components/day-nav";
import { STAGE_NAMES } from "@/lib/stages";

export const metadata = { title: "Girl detail — Founders Club Admin" };

const DAY_LABEL: Record<string, string> = {
  SUN: "Sun",
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
};

function formatDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toISOString().slice(0, 10);
}

function parseJsonArray(s: string | null | undefined): string[] {
  if (!s) return [];
  try {
    const arr = JSON.parse(s);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function parseJsonObject(s: string | null | undefined): Record<string, unknown> | null {
  if (!s) return null;
  try {
    const obj = JSON.parse(s);
    return obj && typeof obj === "object" ? obj : null;
  } catch {
    return null;
  }
}

export default async function GirlDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || session.userType !== "admin") redirect("/admin/login");

  const { id } = await params;

  const girl = await prisma.girl.findUnique({
    where: { id },
    include: {
      slot: { include: { squad: true } },
      period: true,
      brand: true,
      artifacts: { orderBy: { day: "asc" } },
      dayProgress: { orderBy: { day: "asc" } },
      promptHistory: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!girl) notFound();

  // Squad lead from PeriodSquad
  const periodSquad = await prisma.periodSquad.findUnique({
    where: {
      periodId_squadId: {
        periodId: girl.periodId,
        squadId: girl.slot.squadId,
      },
    },
  });

  const periodStatus = getPeriodStatus(girl.period);

  const brandColors = parseJsonObject(girl.brand?.brandColors);
  const feelingWords = parseJsonArray(girl.brand?.feelingWords);
  const pitchBullets = parseJsonArray(girl.brand?.pitchBullets);
  const voiceUses = parseJsonArray(girl.brand?.brandVoiceUses);
  const voiceNever = parseJsonArray(girl.brand?.brandVoiceNever);

  const completedDays = girl.dayProgress.filter(
    (p) => p.status === "COMPLETED"
  ).length;

  return (
    <main className="min-h-dvh bg-stone-100">
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="min-w-0">
            <Link
              href={`/admin/periods/${girl.periodId}/girls`}
              className="text-xs text-stone-500 hover:text-stone-900 underline underline-offset-2"
            >
              ← {girl.period.name}
            </Link>
            <h1 className="font-display text-xl font-semibold mt-1">
              {girl.firstName}
              {girl.lastName ? ` ${girl.lastName}` : ""}{" "}
              <span className="font-mono text-sm font-normal text-stone-500">
                · ID {String(girl.displayId).padStart(3, "0")}
              </span>
            </h1>
            <p className="text-xs text-stone-500">
              {girl.slot.squad.name} · {girl.slot.memberCode} · age {girl.age} ·
              led by {periodSquad?.leadName ?? "—"} · period{" "}
              {PERIOD_STATUS_LABEL[periodStatus].toLowerCase()}
            </p>
          </div>
          <LogoutButton variant="dark" />
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Quick stats */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Stat label="Days complete" value={`${completedDays} / 10`} />
          <Stat label="Artifacts" value={girl.artifacts.length} />
          <Stat label="Prompts written" value={girl.promptHistory.length} />
          <Stat label="Joined" value={formatDate(girl.createdAt)} />
        </section>

        {/* Photo + identity */}
        <section className="bg-white rounded-lg border border-stone-200 p-6 flex gap-6 items-start flex-wrap">
          <div
            className="size-32 shrink-0 rounded-lg border-2 border-stone-300 bg-stone-100 flex items-center justify-center"
            aria-label="Founder photo"
          >
            {girl.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={girl.photoUrl}
                alt={`${girl.firstName}'s founder photo`}
                className="w-full h-full object-cover rounded"
              />
            ) : (
              <span className="text-xs text-stone-400 italic">No photo yet</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold">Identity</h2>
            <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-sm">
              <Field label="First name" value={girl.firstName} />
              <Field label="Last name" value={girl.lastName ?? "—"} />
              <Field label="Display ID" value={String(girl.displayId).padStart(3, "0")} mono />
              <Field label="Slot code" value={girl.slot.memberCode} mono />
              <Field label="Squad" value={girl.slot.squad.name} />
              <Field label="Age" value={String(girl.age)} />
              <Field label="Period" value={girl.period.name} />
              <Field label="Squad lead" value={periodSquad?.leadName ?? "—"} />
            </dl>
          </div>
        </section>

        {/* Brand */}
        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">Brand</h2>
          {girl.brand?.name ? (
            <div className="mt-3 space-y-3">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-sm">
                <Field label="Name (Day 1)" value={girl.brand.name} />
                <Field label="Tagline (Day 5)" value={girl.brand.tagline ?? "—"} />
                <Field
                  label="Description (Day 1)"
                  value={girl.brand.description ?? "—"}
                  span2
                />
                <Field label="Site format (Day 3)" value={girl.brand.siteFormat ?? "—"} />
                <Field label="Site URL (Day 3-4)" value={girl.brand.siteUrl ?? "—"} mono />
              </dl>

              {brandColors && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-stone-500 mb-1">
                    Brand colors (Day 2)
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    {Object.entries(brandColors).map(([k, v]) => (
                      <div key={k} className="flex items-center gap-2 text-xs">
                        <span
                          className="inline-block size-5 rounded border border-stone-300"
                          style={{ background: typeof v === "string" ? v : undefined }}
                        />
                        <span className="font-mono">
                          {k}: {String(v)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {feelingWords.length > 0 && (
                <ListField
                  label="Feeling words (Day 2)"
                  items={feelingWords}
                />
              )}
              {pitchBullets.length > 0 && (
                <ListField
                  label="Pitch (Day 5)"
                  items={pitchBullets}
                />
              )}
              {voiceUses.length > 0 && (
                <ListField label="Voice: uses (Day 4)" items={voiceUses} />
              )}
              {voiceNever.length > 0 && (
                <ListField label="Voice: never (Day 4)" items={voiceNever} />
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm italic text-stone-500">
              No brand created yet. Will populate once she does Day 1.
            </p>
          )}
        </section>

        {/* Stage / day progress */}
        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">Day progress</h2>
          <p className="mt-1 text-sm text-stone-500">
            One row per day. Stage groupings shown for reference.
          </p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-stone-500 border-b border-stone-200">
                <th className="py-2">Day</th>
                <th className="py-2">Title</th>
                <th className="py-2">Stage</th>
                <th className="py-2">Status</th>
                <th className="py-2">Completed</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 10 }, (_, i) => i).map((day) => {
                const p = girl.dayProgress.find((pp) => pp.day === day);
                const status = p?.status ?? "NOT_STARTED";
                const stageNum = stageForDay(day);
                return (
                  <tr key={day} className="border-b border-stone-100">
                    <td className="py-2 font-mono text-xs">{day}</td>
                    <td className="py-2">{getDayTitle(day)}</td>
                    <td className="py-2 text-stone-500">
                      {stageNum > 0 ? STAGE_NAMES[stageNum] : "—"}
                    </td>
                    <td className="py-2">
                      <span
                        className={[
                          "inline-flex rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]",
                          status === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700"
                            : status === "IN_PROGRESS"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-stone-100 text-stone-500",
                        ].join(" ")}
                      >
                        {status.replace("_", " ").toLowerCase()}
                      </span>
                    </td>
                    <td className="py-2 text-xs text-stone-500">
                      {formatDate(p?.completedAt ?? null)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {/* Artifacts */}
        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">
            Artifacts ({girl.artifacts.length})
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Everything she uploaded — logo, site, storyboard frames, ad video,
            booth photo.
          </p>
          {girl.artifacts.length === 0 ? (
            <p className="mt-3 text-sm italic text-stone-500">
              No artifacts yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100">
              {girl.artifacts.map((a) => (
                <li
                  key={a.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      Day {a.day} ·{" "}
                      <span className="font-mono text-xs">{a.type}</span>
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5 truncate">
                      <span className="font-mono">{a.url}</span> ·{" "}
                      {formatDate(a.createdAt)}
                    </p>
                  </div>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-shrink-0 text-xs font-semibold text-stone-700 underline underline-offset-2"
                  >
                    Open ↗
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Prompts */}
        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">
            Prompts she wrote ({girl.promptHistory.length})
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Every AI prompt the portal built for her, newest first. Useful for
            the brand book and the marketing line on prompt count.
          </p>
          {girl.promptHistory.length === 0 ? (
            <p className="mt-3 text-sm italic text-stone-500">
              No prompts yet — populated once she runs a wizard.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {girl.promptHistory.map((p) => (
                <li
                  key={p.id}
                  className="border border-stone-200 rounded-lg p-3"
                >
                  <p className="text-xs uppercase tracking-wider text-stone-500">
                    Day {p.day} · {p.task} · {formatDate(p.createdAt)}
                  </p>
                  <pre className="mt-1 text-xs font-mono bg-stone-50 p-2 rounded whitespace-pre-wrap text-stone-700">
                    {p.prompt}
                  </pre>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function stageForDay(day: number): number {
  // Mirror lib/stages STAGE_BY_DAY without importing it for the admin
  // table render (avoids a heavier client bundle on this server page).
  if (day === 1) return 1;
  if (day === 2) return 2;
  if (day === 3 || day === 4 || day === 5) return 3;
  if (day === 6 || day === 7) return 4;
  if (day === 8) return 5;
  if (day === 9) return 6;
  return 0;
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-lg border border-stone-200 p-4">
      <p className="text-xs uppercase tracking-wider text-stone-500">{label}</p>
      <p className="font-display text-2xl font-semibold mt-1">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  mono = false,
  span2 = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  span2?: boolean;
}) {
  return (
    <div className={span2 ? "sm:col-span-2" : ""}>
      <dt className="text-xs uppercase tracking-wider text-stone-500">{label}</dt>
      <dd className={`mt-0.5 ${mono ? "font-mono text-xs" : "text-sm"} text-stone-800 break-words`}>
        {value}
      </dd>
    </div>
  );
}

function ListField({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-stone-500">{label}</p>
      <ul className="mt-1 list-disc list-inside text-sm text-stone-800 space-y-0.5">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}
