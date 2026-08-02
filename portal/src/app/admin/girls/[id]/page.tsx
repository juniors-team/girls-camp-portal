import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { getPeriodStatus, PERIOD_STATUS_LABEL } from "@/lib/periods";
import { getDayTitle } from "@/components/day-nav";
import { STAGE_NAMES } from "@/lib/stages";
import { GirlAdminControls } from "./girl-admin-controls";
import { normalizeHex } from "@/lib/day-2-types";
import { decryptSecret, secretsEnabled } from "@/lib/secrets";

export const metadata = { title: "Girl detail — Girls Camp Admin" };

function formatDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toISOString().slice(0, 10);
}

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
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

  // All squads in this period — the set she can be moved between.
  const periodSquads = await prisma.periodSquad.findMany({
    where: { periodId: girl.periodId },
    include: { squad: true },
    orderBy: { squad: { name: "asc" } },
  });
  const squadOptions = periodSquads.map((ps) => ({
    id: ps.squad.id,
    name: ps.squad.name,
  }));

  const periodStatus = getPeriodStatus(girl.period);

  const brandColors = asObject(girl.brand?.brandColors);
  const feelingWords = asStringArray(girl.brand?.feelingWords);
  const pitchBullets = asStringArray(girl.brand?.pitchBullets);
  const voiceUses = asStringArray(girl.brand?.brandVoiceUses);
  const voiceNever = asStringArray(girl.brand?.brandVoiceNever);

  // Day 1 INPUTS — what she typed into the prompt builder, saved on
  // Brand.worldDump as { problem, audience, brandKind, whyDifferent, extraDetail, ideaCount }.
  const worldDump = asObject(girl.brand?.worldDump);
  const day1Inputs = worldDump
    ? {
        problem: typeof worldDump.problem === "string" ? worldDump.problem : "",
        audience:
          typeof worldDump.audience === "string" ? worldDump.audience : "",
        brandKind:
          typeof worldDump.brandKind === "string" ? worldDump.brandKind : "",
        whyDifferent:
          typeof worldDump.whyDifferent === "string"
            ? worldDump.whyDifferent
            : "",
        extraDetail:
          typeof worldDump.extraDetail === "string"
            ? worldDump.extraDetail
            : "",
        ideaCount:
          typeof worldDump.ideaCount === "number" ? worldDump.ideaCount : null,
      }
    : null;
  const day1Progress = girl.dayProgress.find((p) => p.day === 1);
  const day1Done = day1Progress?.status === "COMPLETED";
  const hasDay1Data = day1Inputs !== null || day1Done;
  const day1Prompt = girl.promptHistory.find(
    (p) => p.day === 1 && p.task === "ideation"
  );
  const brandKindLabels: Record<string, string> = {
    product: "📦 Product",
    service: "🛠️ Service",
    app: "📱 App",
    community: "👥 Community",
  };

  const completedDays = girl.dayProgress.filter(
    (p) => p.status === "COMPLETED"
  ).length;

  // Website (Lovable) account — Day 4. Password is stored encrypted; decrypt
  // for the admin view only. Shown when her squad creates emails OR she's
  // already saved one.
  const showWebsiteAccount =
    Boolean(periodSquad?.createsEmail) || Boolean(girl.lovableEmail);
  const decryptedPassword = decryptSecret(girl.lovablePasswordEnc);
  const passwordDisplay = girl.lovablePasswordEnc
    ? decryptedPassword ??
      (secretsEnabled()
        ? "⚠ couldn't decrypt"
        : "🔒 set SECRETS_ENCRYPTION_KEY to read")
    : "—";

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
              {girl.slot.squad.name} · {girl.slot.memberCode} · age{" "}
              {girl.age ?? "—"} · led by {periodSquad?.leadName ?? "—"} ·
              period {PERIOD_STATUS_LABEL[periodStatus].toLowerCase()}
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
              <Field label="Age" value={girl.age != null ? String(girl.age) : "—"} />
              <Field label="Period" value={girl.period.name} />
              <Field label="Squad lead" value={periodSquad?.leadName ?? "—"} />
            </dl>
          </div>
        </section>

        {/* Website account (Lovable / Gmail) — Day 4 */}
        {showWebsiteAccount && (
          <section className="bg-white rounded-lg border border-stone-200 p-6">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="font-display text-lg font-semibold">
                Website account
              </h2>
              <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-800">
                Admin only · sensitive
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              The Gmail she made on Day 4 to sign into Lovable. The password is
              stored encrypted and shown here only to you.
            </p>
            <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-sm">
              <Field label="Email" value={girl.lovableEmail ?? "—"} mono span2 />
              <Field label="Password" value={passwordDisplay} mono span2 />
            </dl>
            {!girl.lovableEmail && (
              <p className="mt-2 text-xs italic text-stone-500">
                Her squad creates emails, but she hasn&apos;t saved one yet.
              </p>
            )}
          </section>
        )}

        {/* Manage — edit name / delete */}
        <GirlAdminControls
          girlId={girl.id}
          firstName={girl.firstName}
          lastName={girl.lastName}
          fullName={`${girl.firstName}${girl.lastName ? ` ${girl.lastName}` : ""}`}
          currentSquadId={girl.slot.squadId}
          currentSquadName={girl.slot.squad.name}
          squadOptions={squadOptions}
        />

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
                          style={{ background: normalizeHex(v) || undefined }}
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
                  label="Pitch (Day 9)"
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

        {/* Day 1 — Ideation submission (the real meat of what she made) */}
        {hasDay1Data && (
          <section className="bg-white rounded-lg border border-stone-200 p-6">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Day 1 — Ideation
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  What she submitted after working with ChatGPT.
                </p>
              </div>
              <span
                className={[
                  "inline-flex rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]",
                  day1Done
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700",
                ].join(" ")}
              >
                {day1Done ? "✓ Locked in" : "Draft"}
              </span>
            </div>

            {/* OUTPUTS — what she pasted back after ChatGPT */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
              <Field
                label="Brand name"
                value={girl.brand?.name ?? "—"}
                span2
              />
              <Field
                label="The idea she picked"
                value={girl.brand?.description ?? "—"}
                span2
              />
              <Field
                label="Target audience"
                value={girl.brand?.targetAudience ?? "—"}
                span2
              />
              <Field
                label="Brand story"
                value={girl.brand?.brandStory ?? "—"}
                span2
              />
            </div>

            {/* INPUTS — the world dump that built the prompt */}
            {day1Inputs && (
              <div className="mt-6">
                <p className="text-xs uppercase tracking-wider text-stone-500 mb-2">
                  What she put in
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 bg-stone-50 border border-stone-200 rounded-lg p-4">
                  <Field
                    label="Problem to solve"
                    value={day1Inputs.problem || "—"}
                    span2
                  />
                  <Field
                    label="Who it's helping"
                    value={day1Inputs.audience || "—"}
                    span2
                  />
                  <Field
                    label="Kind of brand"
                    value={
                      day1Inputs.brandKind
                        ? brandKindLabels[day1Inputs.brandKind] ??
                          day1Inputs.brandKind
                        : "—"
                    }
                  />
                  <Field
                    label="Ideas requested"
                    value={
                      day1Inputs.ideaCount != null
                        ? String(day1Inputs.ideaCount)
                        : "—"
                    }
                  />
                  <Field
                    label="Why hers is different"
                    value={day1Inputs.whyDifferent || "—"}
                    span2
                  />
                  <Field
                    label="Extra context for ChatGPT"
                    value={day1Inputs.extraDetail || "—"}
                    span2
                  />
                </div>
              </div>
            )}

            {/* The prompt — collapsed by default, expandable */}
            {day1Prompt && (
              <details className="mt-4 group">
                <summary className="cursor-pointer text-xs uppercase tracking-wider text-stone-500 hover:text-stone-700">
                  ▸ Prompt she sent to ChatGPT
                </summary>
                <pre className="mt-2 text-xs font-mono bg-stone-50 border border-stone-200 p-3 rounded whitespace-pre-wrap text-stone-700">
                  {day1Prompt.prompt}
                </pre>
              </details>
            )}
          </section>
        )}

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
  if (day === 2 || day === 3) return 2;
  if (day === 4 || day === 5 || day === 6) return 3;
  if (day === 7 || day === 8) return 4;
  if (day === 9) return 5;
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
