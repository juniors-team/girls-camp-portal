"use client";

import { useActionState, useState } from "react";
import { createPeriodAction, type CreatePeriodResult } from "./actions";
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

// A squad name is either one of the preset palette names or a custom one the
// admin types. Login uses the squad name as a keyword, so it must be letters
// (Latin or Arabic), spaces, or hyphens — matches the login validation.
type Squad = string;
type SquadConfig = { roster: string; leadName: string };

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
      return { ok: false, error: `"${name}" is already added.` };
  }
  return { ok: true, name };
}

export function NewPeriodForm() {
  const [state, formAction, pending] = useActionState<
    CreatePeriodResult | null,
    FormData
  >(createPeriodAction, null);

  // Schedule
  const [name, setName] = useState("Summer 2026 — Period 1");
  const [startDate, setStartDate] = useState("2026-07-05");
  const [endDate, setEndDate] = useState("2026-07-15");
  const [activeDays, setActiveDays] = useState<Set<(typeof DAY_CODES)[number]>>(
    new Set(["SUN", "MON", "TUE", "WED", "THU"])
  );
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");

  // Squad selection + per-squad config (roster + lead)
  const [selectedSquads, setSelectedSquads] = useState<Set<Squad>>(
    new Set(["Amber", "Coral", "Mauve"])
  );
  const [squadConfigs, setSquadConfigs] = useState<
    Partial<Record<Squad, SquadConfig>>
  >({});
  // Custom squad name entry
  const [customName, setCustomName] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  function addCustomSquad() {
    const result = validateSquadName(customName, selectedSquads);
    if (!result.ok) {
      setCustomError(result.error);
      return;
    }
    setSelectedSquads((prev) => new Set(prev).add(result.name));
    setCustomName("");
    setCustomError(null);
  }

  // Selected squads that aren't in the preset palette — rendered as their own
  // removable chips so custom names stay visible.
  const customSelected = Array.from(selectedSquads).filter(
    (s) => !PALETTE.includes(s as (typeof PALETTE)[number])
  );

  function toggleDay(code: (typeof DAY_CODES)[number]) {
    const next = new Set(activeDays);
    next.has(code) ? next.delete(code) : next.add(code);
    setActiveDays(next);
  }

  function toggleSquad(s: Squad) {
    const next = new Set(selectedSquads);
    next.has(s) ? next.delete(s) : next.add(s);
    setSelectedSquads(next);
  }

  function updateSquad(s: Squad, patch: Partial<SquadConfig>) {
    setSquadConfigs((prev) => ({
      ...prev,
      [s]: {
        roster: prev[s]?.roster ?? "",
        leadName: prev[s]?.leadName ?? "",
        ...patch,
      },
    }));
  }

  function payload() {
    const squads = Array.from(selectedSquads).map((s) => {
      const cfg = squadConfigs[s] ?? { roster: "", leadName: "" };
      const entries = parseRosterText(cfg.roster);
      return {
        name: s,
        leadName: cfg.leadName.trim() || null,
        roster: entries.map((e) => ({
          firstName: e.firstName,
          lastName: e.lastName ?? null,
        })),
      };
    });
    return {
      name,
      startDate,
      endDate,
      activeDays: Array.from(activeDays),
      startTime,
      endTime,
      squads,
    };
  }

  const predictedStatus = statusFromDates(startDate, endDate);
  const startsInPast = isPastDate(startDate);
  const endsInPast = isPastDate(endDate);

  const totalGirls = Array.from(selectedSquads).reduce(
    (sum, s) => sum + parseRosterText(squadConfigs[s]?.roster ?? "").length,
    0
  );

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
          <p className="mt-0.5 text-sm text-[var(--brown)]">When this camp runs.</p>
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
          <p className="mt-1.5 text-xs text-[var(--brown)]">
            Pick the days the camp meets — like Google Calendar recurrence.
          </p>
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
      </section>

      {/* SECTION 2 — Squads */}
      <section className="bg-white rounded-2xl border-2 border-[var(--charcoal)] p-6 shadow-[3px_3px_0_var(--charcoal)] space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--charcoal)]">
            2. Squads
          </h2>
          <p className="mt-0.5 text-sm text-[var(--brown)]">
            Pick preset squad names or add your own. Up to 15 girls per squad.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PALETTE.map((s) => {
            const on = selectedSquads.has(s);
            return (
              <button
                type="button"
                key={s}
                onClick={() => toggleSquad(s)}
                className={[
                  "rounded-[100px] border-2 border-[var(--charcoal)] px-4 py-2 text-sm font-semibold transition-all",
                  on
                    ? "bg-[var(--coral)] text-white shadow-[2px_2px_0_var(--charcoal)]"
                    : "bg-white text-[var(--charcoal)] hover:bg-[var(--cream)]",
                ].join(" ")}
              >
                {s}
              </button>
            );
          })}
          {customSelected.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => toggleSquad(s)}
              className="rounded-[100px] border-2 border-[var(--charcoal)] px-4 py-2 text-sm font-semibold bg-[var(--coral)] text-white shadow-[2px_2px_0_var(--charcoal)] transition-all"
            >
              {s} <span aria-hidden className="ml-1 opacity-80">×</span>
            </button>
          ))}
        </div>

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
              Give each concurrent period distinct squad names.
            </p>
          )}
        </div>
      </section>

      {/* SECTION 3 — Per-squad config: lead + optional roster */}
      <section className="bg-white rounded-2xl border-2 border-[var(--charcoal)] p-6 shadow-[3px_3px_0_var(--charcoal)] space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--charcoal)]">
            3. Squad leads + rosters
          </h2>
          <p className="mt-0.5 text-sm text-[var(--brown)]">
            For each squad: who leads it, and (optionally) who&apos;s in it. You
            can leave rosters empty now and add girls later via the period
            edit page.
          </p>
        </div>

        {selectedSquads.size === 0 ? (
          <p className="text-sm italic text-[var(--brown)]">
            Pick at least one squad above first.
          </p>
        ) : (
          <div className="space-y-6">
            {Array.from(selectedSquads).map((s) => {
              const cfg = squadConfigs[s] ?? { roster: "", leadName: "" };
              const count = parseRosterText(cfg.roster).length;
              return (
                <div
                  key={s}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3"
                >
                  <h3 className="font-display text-lg font-semibold text-[var(--charcoal)]">
                    {s}
                  </h3>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
                      Squad lead (optional)
                    </label>
                    <input
                      type="text"
                      value={cfg.leadName}
                      onChange={(e) =>
                        updateSquad(s, { leadName: e.target.value })
                      }
                      placeholder="Maya"
                      className="w-full sm:max-w-xs border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-base bg-white"
                    />
                    <p className="mt-1 text-xs text-[var(--brown)]">
                      Shows up on the squad polaroid in Day 0 and in admin
                      views. Edit anytime.
                    </p>
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)] mb-1">
                      <span>Roster (optional)</span>
                      <span
                        className={count > 15 ? "text-[var(--coral-dark)]" : ""}
                      >
                        {count} / 15
                      </span>
                    </label>
                    <textarea
                      rows={6}
                      value={cfg.roster}
                      onChange={(e) =>
                        updateSquad(s, { roster: e.target.value })
                      }
                      placeholder={
                        "Layan\nMaya Bint Saud\nKhaled, Noor\n…"
                      }
                      className="w-full border-2 border-[var(--charcoal)] rounded-lg px-3 py-2 text-sm bg-white font-mono"
                    />
                    <p className="mt-1 text-xs text-[var(--brown)]">
                      One name per line. Accepts <code>First</code>,{" "}
                      <code>First Last</code>, or <code>Last, First</code>.
                      Leave empty to add girls later.
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 4 — Status preview (replaces the old activate checkbox) */}
      <section className="bg-white rounded-2xl border-2 border-[var(--charcoal)] p-6 shadow-[3px_3px_0_var(--charcoal)] space-y-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--charcoal)]">
            4. Status
          </h2>
          <p className="mt-0.5 text-sm text-[var(--brown)]">
            Periods go <b>active</b> on their start date and <b>end</b> on
            their end date — automatically. No manual toggle.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--brown)]">
            With these dates this period would be:
          </span>
          {predictedStatus ? (
            <span
              className={[
                "inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.12em]",
                predictedStatus === "active"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : predictedStatus === "upcoming"
                  ? "border-amber-700 bg-amber-50 text-amber-800"
                  : "border-stone-500 bg-stone-100 text-stone-700",
              ].join(" ")}
            >
              {PERIOD_STATUS_LABEL[predictedStatus]}
            </span>
          ) : null}
        </div>

        {(startsInPast || endsInPast) && (
          <p className="text-xs text-amber-800 bg-amber-50 border-l-2 border-amber-700 px-3 py-1.5 rounded-r-md">
            ⚠ {endsInPast
              ? "Both dates are in the past — this period will start as ended."
              : "Start date is in the past — the period will be considered active right away."}
          </p>
        )}
      </section>

      {/* Sticky submit */}
      <div className="flex items-center justify-between gap-4 sticky bottom-4 bg-[var(--cream)] border-2 border-[var(--charcoal)] rounded-2xl px-5 py-4 shadow-[3px_3px_0_var(--charcoal)]">
        <p className="text-sm text-[var(--brown)]">
          <b className="text-[var(--charcoal)]">{selectedSquads.size}</b> squad
          {selectedSquads.size === 1 ? "" : "s"} ·{" "}
          <b className="text-[var(--charcoal)]">{totalGirls}</b> girl
          {totalGirls === 1 ? "" : "s"} on the rosters
        </p>
        <button
          type="submit"
          disabled={pending || selectedSquads.size === 0}
          className="rounded-[100px] border-2 border-[var(--charcoal)] bg-[var(--coral)] px-5 py-2.5 text-sm font-semibold text-white shadow-[3px_3px_0_var(--charcoal)] transition-all hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_var(--charcoal)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0"
        >
          {pending ? "Creating..." : "Create period →"}
        </button>
      </div>
    </form>
  );
}
