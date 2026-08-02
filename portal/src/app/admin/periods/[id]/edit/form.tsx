"use client";

import { useActionState, useState } from "react";
import { updatePeriodAction, type EditPeriodResult } from "./actions";
import { LeadPhotoUploader } from "./lead-photo-uploader";
import { parseRosterText } from "@/lib/roster";
import { isPastDate, PERIOD_STATUS_LABEL, type PeriodStatus } from "@/lib/periods";

function statusFromDates(start: string, end: string): PeriodStatus | null {
  if (!start || !end) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (start > today) return "upcoming";
  if (end < today) return "ended";
  return "active";
}

const PALETTE = [
  "Amber",
  "Coral",
  "Rose",
  "Sky",
  "Mint",
  "Sand",
  "Mauve",
] as const;
const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
const DAY_LABELS: Record<(typeof DAY_CODES)[number], string> = {
  SUN: "Sun",
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
};

// Login uses the squad name as a keyword, so custom names must be letters
// (Latin or Arabic), spaces, or hyphens — matches the login validation.
const SQUAD_NAME_RE = /^[a-zA-Z؀-ۿ][a-zA-Z؀-ۿ\s-]*$/;

function validateSquadName(
  raw: string,
  taken: Iterable<string>
): { ok: true; name: string } | { ok: false; error: string } {
  const name = raw.trim();
  if (name.length < 2) return { ok: false, error: "At least 2 letters." };
  if (name.length > 40) return { ok: false, error: "Keep it under 40 characters." };
  if (!SQUAD_NAME_RE.test(name))
    return { ok: false, error: "Letters, spaces, and hyphens only." };
  const lower = name.toLowerCase();
  for (const t of taken) {
    if (t.toLowerCase() === lower)
      return { ok: false, error: `"${name}" is already in this period.` };
  }
  return { ok: true, name };
}

type GirlSnap = {
  id: string;
  displayId: number;
  firstName: string;
  lastName: string | null;
};

export type ExistingSquadInitial = {
  periodSquadId: string;
  squadId: string;
  squadName: string;
  leadName: string;
  leadPhotoUrl: string | null;
  createsEmail: boolean;
  girls: GirlSnap[];
};

export type EditFormProps = {
  periodId: string;
  initial: {
    name: string;
    startDate: string;
    endDate: string;
    activeDays: (typeof DAY_CODES)[number][];
    startTime: string;
    endTime: string;
  };
  existingSquads: ExistingSquadInitial[];
};

export function EditPeriodForm({
  periodId,
  initial,
  existingSquads,
}: EditFormProps) {
  const [state, formAction, pending] = useActionState<
    EditPeriodResult | null,
    FormData
  >(updatePeriodAction, null);

  // Schedule
  const [name, setName] = useState(initial.name);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [endDate, setEndDate] = useState(initial.endDate);
  const [activeDays, setActiveDays] = useState<Set<(typeof DAY_CODES)[number]>>(
    new Set(initial.activeDays)
  );
  const [startTime, setStartTime] = useState(initial.startTime);
  const [endTime, setEndTime] = useState(initial.endTime);

  // Existing squads — track lead name edits + "add girls" textarea per squad
  type ExistingEdit = {
    leadName: string;
    addRoster: string;
    createsEmail: boolean;
  };
  const [existingEdits, setExistingEdits] = useState<
    Record<string, ExistingEdit>
  >(() =>
    Object.fromEntries(
      existingSquads.map((s) => [
        s.periodSquadId,
        { leadName: s.leadName, addRoster: "", createsEmail: s.createsEmail },
      ])
    )
  );

  function updateExisting(id: string, patch: Partial<ExistingEdit>) {
    setExistingEdits((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  }

  // New squads to add
  type NewSquad = {
    id: number;
    name: string;
    leadName: string;
    roster: string;
    createsEmail: boolean;
  };
  const [newSquads, setNewSquads] = useState<NewSquad[]>([]);
  const [nextNewId, setNextNewId] = useState(1);
  // Custom squad name entry
  const [customName, setCustomName] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  function addNewSquad(name: string) {
    if (!name) return;
    // Prevent picking a squad that's already in the period
    const alreadyIn =
      existingSquads.some((s) => s.squadName === name) ||
      newSquads.some((s) => s.name === name);
    if (alreadyIn) return;
    setNewSquads((prev) => [
      ...prev,
      { id: nextNewId, name, leadName: "", roster: "", createsEmail: false },
    ]);
    setNextNewId((n) => n + 1);
  }

  function addCustomSquad() {
    const taken = [
      ...existingSquads.map((s) => s.squadName),
      ...newSquads.map((s) => s.name),
    ];
    const result = validateSquadName(customName, taken);
    if (!result.ok) {
      setCustomError(result.error);
      return;
    }
    addNewSquad(result.name);
    setCustomName("");
    setCustomError(null);
  }

  function updateNewSquad(id: number, patch: Partial<Omit<NewSquad, "id">>) {
    setNewSquads((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  }

  function removeNewSquad(id: number) {
    setNewSquads((prev) => prev.filter((s) => s.id !== id));
  }

  function toggleDay(code: (typeof DAY_CODES)[number]) {
    const next = new Set(activeDays);
    next.has(code) ? next.delete(code) : next.add(code);
    setActiveDays(next);
  }

  function payload() {
    return {
      periodId,
      name,
      startDate,
      endDate,
      activeDays: Array.from(activeDays),
      startTime,
      endTime,
      existingSquads: existingSquads.map((s) => {
        const edit = existingEdits[s.periodSquadId];
        const roster = parseRosterText(edit?.addRoster ?? "").map((e) => ({
          firstName: e.firstName,
          lastName: e.lastName ?? null,
        }));
        return {
          periodSquadId: s.periodSquadId,
          squadId: s.squadId,
          squadName: s.squadName,
          leadName: edit?.leadName.trim() || null,
          createsEmail: Boolean(edit?.createsEmail),
          addRoster: roster,
        };
      }),
      newSquads: newSquads.map((s) => ({
        name: s.name,
        leadName: s.leadName.trim() || null,
        createsEmail: s.createsEmail,
        addRoster: parseRosterText(s.roster).map((e) => ({
          firstName: e.firstName,
          lastName: e.lastName ?? null,
        })),
      })),
    };
  }

  // Available squad names for "Add squad" — palette minus those already in period
  const usedNames = new Set([
    ...existingSquads.map((s) => s.squadName),
    ...newSquads.map((s) => s.name),
  ]);
  const availablePalette = PALETTE.filter((p) => !usedNames.has(p));

  return (
    <form
      action={(formData) => {
        formData.set("payload", JSON.stringify(payload()));
        formAction(formData);
      }}
      className="space-y-8 max-w-3xl"
    >
      {state && "error" in state && (
        <p className="rounded-lg border-2 border-[var(--coral-dark)] bg-[var(--coral)]/10 px-4 py-3 text-sm text-[var(--coral-dark)]">
          {state.error}
        </p>
      )}

      {/* SECTION 1 — Schedule */}
      <section className="bg-white rounded-2xl border-2 border-[var(--charcoal)] p-6 shadow-[3px_3px_0_var(--charcoal)] space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--charcoal)]">
            1. Schedule
          </h2>
          <p className="mt-0.5 text-sm text-[var(--brown)]">
            Adjust name, dates, days, and the daily window.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
            Period name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-[var(--cream)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
              Start date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-[var(--cream)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
              End date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
              className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-[var(--cream)]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-2">
            Active days
          </label>
          <div className="flex flex-wrap gap-2">
            {DAY_CODES.map((code) => {
              const on = activeDays.has(code);
              return (
                <button
                  type="button"
                  key={code}
                  onClick={() => toggleDay(code)}
                  className={[
                    "rounded-[100px] border-2 border-[var(--charcoal)] px-3.5 py-1.5 text-xs font-semibold transition-all",
                    on
                      ? "bg-[var(--charcoal)] text-white shadow-[2px_2px_0_var(--coral)]"
                      : "bg-white text-[var(--charcoal)] hover:bg-[var(--cream)]",
                  ].join(" ")}
                >
                  {DAY_LABELS[code]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
              Start time
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-[var(--cream)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
              End time
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
              className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-[var(--cream)]"
            />
          </div>
        </div>

        {(() => {
          const predicted = statusFromDates(startDate, endDate);
          const past = isPastDate(startDate);
          return (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)]">
                  Status (from these dates):
                </span>
                {predicted && (
                  <span
                    className={[
                      "inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.12em]",
                      predicted === "active"
                        ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                        : predicted === "upcoming"
                        ? "border-amber-700 bg-amber-50 text-amber-800"
                        : "border-stone-500 bg-stone-100 text-stone-700",
                    ].join(" ")}
                  >
                    {PERIOD_STATUS_LABEL[predicted]}
                  </span>
                )}
              </div>
              {past && (
                <p className="text-xs text-amber-800 bg-amber-50 border-l-2 border-amber-700 px-3 py-1.5 rounded-r-md">
                  ⚠ Start date is in the past — the period is considered active right away (or already ended if the end date is past too).
                </p>
              )}
              <p className="text-xs text-[var(--brown)]">
                Status auto-derives from dates. No manual activation toggle.
              </p>
            </div>
          );
        })()}
      </section>

      {/* SECTION 2 — Existing squads */}
      <section className="bg-white rounded-2xl border-2 border-[var(--charcoal)] p-6 shadow-[3px_3px_0_var(--charcoal)] space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--charcoal)]">
            2. Squads in this period
          </h2>
          <p className="mt-0.5 text-sm text-[var(--brown)]">
            Change the lead, add more girls. Removing girls or whole squads
            comes in a follow-up — for now, contact me if you need a row gone.
          </p>
        </div>

        {existingSquads.length === 0 ? (
          <p className="text-sm italic text-[var(--brown)]">
            No squads in this period yet. Add one below.
          </p>
        ) : (
          <div className="space-y-5">
            {existingSquads.map((s) => {
              const edit = existingEdits[s.periodSquadId];
              const addCount = parseRosterText(edit?.addRoster ?? "").length;
              return (
                <div
                  key={s.periodSquadId}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3"
                >
                  <div className="flex items-baseline justify-between gap-3 flex-wrap">
                    <h3 className="font-display text-lg font-semibold text-[var(--charcoal)]">
                      {s.squadName}
                    </h3>
                    <span className="text-xs text-stone-500">
                      {s.girls.length} girl{s.girls.length === 1 ? "" : "s"} currently
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
                      Squad lead
                    </label>
                    <input
                      type="text"
                      value={edit?.leadName ?? ""}
                      onChange={(e) =>
                        updateExisting(s.periodSquadId, {
                          leadName: e.target.value,
                        })
                      }
                      placeholder="(no lead set)"
                      className="w-full sm:max-w-xs border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-white"
                    />
                  </div>

                  <div className="pt-2 border-t border-stone-200">
                    <LeadPhotoUploader
                      periodSquadId={s.periodSquadId}
                      squadName={s.squadName}
                      initialPhotoUrl={s.leadPhotoUrl}
                    />
                  </div>

                  <div className="pt-2 border-t border-stone-200">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(edit?.createsEmail)}
                        onChange={(e) =>
                          updateExisting(s.periodSquadId, {
                            createsEmail: e.target.checked,
                          })
                        }
                        className="mt-0.5 size-4 accent-[var(--coral)]"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-[var(--charcoal)]">
                          Girls create a Gmail in the portal
                        </span>
                        <span className="block text-xs text-[var(--brown)]">
                          On Day 4, girls in {s.squadName} pick a brand email +
                          password (saved for you) before building on Lovable. Off
                          = skip straight to Lovable.
                        </span>
                      </span>
                    </label>
                  </div>

                  {s.girls.length > 0 && (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-[var(--brown)] font-semibold">
                        Current roster ({s.girls.length})
                      </summary>
                      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-stone-700">
                        {s.girls.map((g) => (
                          <li key={g.id} className="flex gap-2">
                            <span className="font-mono text-xs text-stone-500">
                              {String(g.displayId).padStart(3, "0")}
                            </span>
                            <span>
                              {g.firstName}
                              {g.lastName ? ` ${g.lastName}` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}

                  <div>
                    <label className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
                      <span>Add girls (optional)</span>
                      <span>+{addCount}</span>
                    </label>
                    <textarea
                      rows={4}
                      value={edit?.addRoster ?? ""}
                      onChange={(e) =>
                        updateExisting(s.periodSquadId, {
                          addRoster: e.target.value,
                        })
                      }
                      placeholder={"New girl 1\nFirst Last\nLast, First"}
                      className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-sm bg-white font-mono"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 3 — Add new squads */}
      <section className="bg-white rounded-2xl border-2 border-[var(--charcoal)] p-6 shadow-[3px_3px_0_var(--charcoal)] space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--charcoal)]">
            3. Add a new squad
          </h2>
          <p className="mt-0.5 text-sm text-[var(--brown)]">
            Pick from the palette or add a custom name — only names not already
            in this period are listed.
          </p>
        </div>

        {availablePalette.length === 0 ? (
          <p className="text-sm italic text-[var(--brown)]">
            Every palette squad is already in this period — add a custom one
            below.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {availablePalette.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => addNewSquad(p)}
                className="rounded-[100px] border-2 border-[var(--charcoal)] bg-white text-sm font-semibold text-[var(--charcoal)] px-4 py-2 hover:bg-[var(--cream)] transition"
              >
                + {p}
              </button>
            ))}
          </div>
        )}

        {/* Custom squad name */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
            Add a custom squad
          </label>
          <div className="flex flex-wrap items-start gap-2">
            <input
              type="text"
              value={customName}
              onChange={(e) => {
                setCustomName(e.target.value);
                if (customError) setCustomError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomSquad();
                }
              }}
              placeholder="e.g. Yasmin"
              maxLength={40}
              className="flex-1 min-w-[12rem] border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-[var(--cream)]"
            />
            <button
              type="button"
              onClick={addCustomSquad}
              className="rounded-[100px] border-2 border-[var(--charcoal)] bg-[var(--charcoal)] text-white px-4 py-2 text-sm font-semibold shadow-[2px_2px_0_var(--coral)] hover:opacity-90 transition"
            >
              + Add squad
            </button>
          </div>
          {customError ? (
            <p className="mt-1 text-xs text-[var(--coral-dark)]">{customError}</p>
          ) : (
            <p className="mt-1 text-xs text-[var(--brown)]">
              Girls type this name to log in — letters, spaces, and hyphens only.
            </p>
          )}
        </div>

        {newSquads.length > 0 && (
          <div className="space-y-4">
            {newSquads.map((sq) => {
              const count = parseRosterText(sq.roster).length;
              return (
                <div
                  key={sq.id}
                  className="rounded-xl border-2 border-[var(--coral)] bg-[var(--cream)] p-4 space-y-3"
                >
                  <div className="flex items-baseline justify-between gap-3 flex-wrap">
                    <h3 className="font-display text-lg font-semibold text-[var(--charcoal)]">
                      {sq.name}{" "}
                      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--coral)]">
                        · new
                      </span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeNewSquad(sq.id)}
                      className="text-xs text-[var(--coral-dark)] underline underline-offset-2"
                    >
                      Remove
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
                      Squad lead (optional)
                    </label>
                    <input
                      type="text"
                      value={sq.leadName}
                      onChange={(e) =>
                        updateNewSquad(sq.id, { leadName: e.target.value })
                      }
                      placeholder="Maya"
                      className="w-full sm:max-w-xs border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-white"
                    />
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
                      <span>Initial roster (optional)</span>
                      <span>{count}</span>
                    </label>
                    <textarea
                      rows={5}
                      value={sq.roster}
                      onChange={(e) =>
                        updateNewSquad(sq.id, { roster: e.target.value })
                      }
                      placeholder={"Layan\nMaya Bint Saud\nKhaled, Noor"}
                      className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-sm bg-white font-mono"
                    />
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={sq.createsEmail}
                      onChange={(e) =>
                        updateNewSquad(sq.id, { createsEmail: e.target.checked })
                      }
                      className="mt-0.5 size-4 accent-[var(--coral)]"
                    />
                    <span className="text-sm text-[var(--charcoal)]">
                      Girls create a Gmail in the portal on Day 4
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Sticky submit */}
      <div className="flex items-center justify-between gap-4 sticky bottom-4 bg-[var(--cream)] border-2 border-[var(--charcoal)] rounded-2xl px-5 py-4 shadow-[3px_3px_0_var(--charcoal)]">
        <p className="text-sm text-[var(--brown)]">
          <b className="text-[var(--charcoal)]">{existingSquads.length}</b>{" "}
          existing squad{existingSquads.length === 1 ? "" : "s"} ·{" "}
          <b className="text-[var(--charcoal)]">{newSquads.length}</b> new
        </p>
        <button
          type="submit"
          disabled={pending}
          className="rounded-[100px] border-2 border-[var(--charcoal)] bg-[var(--coral)] px-5 py-2.5 text-sm font-semibold text-white shadow-[3px_3px_0_var(--charcoal)] transition-all hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_var(--charcoal)] disabled:opacity-50"
        >
          {pending ? "Saving..." : "Save changes →"}
        </button>
      </div>
    </form>
  );
}
