"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { deleteGirlsBulkAction } from "@/app/admin/girls/[id]/actions";

export type RosterGirl = {
  id: string;
  displayId: number;
  firstName: string;
  lastName: string | null;
  memberCode: string;
  age: number | null;
  daysCompleted: number;
  artifacts: number;
};

export type RosterSquad = {
  squadName: string;
  girls: RosterGirl[];
};

export function Roster({
  periodId,
  squads,
}: {
  periodId: string;
  squads: RosterSquad[];
}) {
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);

  const allIds = useMemo(
    () => squads.flatMap((s) => s.girls.map((g) => g.id)),
    [squads]
  );
  const total = allIds.length;
  const selectedCount = selected.size;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleSquad(squad: RosterSquad, allOn: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const g of squad.girls) {
        if (allOn) next.delete(g.id);
        else next.add(g.id);
      }
      return next;
    });
  }

  function selectAll() {
    setSelected(new Set(allIds));
  }

  function clearSelection() {
    setSelected(new Set());
  }

  function exitSelectMode() {
    setSelectMode(false);
    setConfirming(false);
    clearSelection();
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600">
          {selectMode
            ? `${selectedCount} of ${total} selected`
            : `${total} girl${total === 1 ? "" : "s"}`}
        </p>
        {selectMode ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="inline-flex items-center rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 px-3 py-1.5 hover:bg-stone-50 transition"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={clearSelection}
              disabled={selectedCount === 0}
              className="inline-flex items-center rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 px-3 py-1.5 hover:bg-stone-50 transition disabled:opacity-40"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={exitSelectMode}
              className="inline-flex items-center rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 px-3 py-1.5 hover:bg-stone-50 transition"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSelectMode(true)}
            disabled={total === 0}
            className="inline-flex items-center rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 px-3 py-1.5 hover:bg-stone-50 transition disabled:opacity-40"
          >
            Select
          </button>
        )}
      </div>

      {squads.map((squad) => {
        const squadSelected = squad.girls.filter((g) =>
          selected.has(g.id)
        ).length;
        const allOn =
          squad.girls.length > 0 && squadSelected === squad.girls.length;
        return (
          <section
            key={squad.squadName}
            className="bg-white rounded-lg border border-stone-200 p-6"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="font-display text-lg font-semibold">
                {squad.squadName} ·{" "}
                <span className="text-sm text-stone-500 font-normal">
                  {squad.girls.length} girl{squad.girls.length === 1 ? "" : "s"}
                </span>
              </h2>
              {selectMode && (
                <button
                  type="button"
                  onClick={() => toggleSquad(squad, allOn)}
                  className="text-xs font-semibold text-stone-600 underline underline-offset-2 hover:text-stone-900"
                >
                  {allOn ? "Deselect squad" : "Select squad"}
                </button>
              )}
            </div>
            <ul className="divide-y divide-stone-100">
              {squad.girls.map((g) => {
                const checked = selected.has(g.id);
                const rowInner = (
                  <div className="flex items-center justify-between gap-3 min-w-0 flex-1">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-xs text-stone-500 shrink-0">
                        {String(g.displayId).padStart(3, "0")}
                      </span>
                      <span className="text-sm font-semibold truncate">
                        {g.firstName}
                        {g.lastName ? ` ${g.lastName}` : ""}
                      </span>
                      <span className="text-xs text-stone-500 hidden sm:inline">
                        · {g.memberCode} · age {g.age ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-stone-500 shrink-0">
                      <span>{g.daysCompleted}/10 days</span>
                      <span>{g.artifacts} artifacts</span>
                      {!selectMode && <span className="text-stone-400">→</span>}
                    </div>
                  </div>
                );

                if (selectMode) {
                  return (
                    <li key={g.id}>
                      <label
                        className={`flex items-center gap-3 py-2.5 rounded px-2 -mx-2 cursor-pointer transition ${
                          checked ? "bg-red-50" : "hover:bg-stone-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(g.id)}
                          className="size-4 shrink-0 accent-red-600"
                        />
                        {rowInner}
                      </label>
                    </li>
                  );
                }

                return (
                  <li key={g.id}>
                    <Link
                      href={`/admin/girls/${g.id}`}
                      className="flex items-center gap-3 py-2.5 hover:bg-stone-50 rounded px-2 -mx-2 transition"
                    >
                      {rowInner}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {/* Sticky bulk action bar */}
      {selectMode && selectedCount > 0 && (
        <div className="sticky bottom-4 z-10">
          {confirming ? (
            <div className="rounded-xl border border-red-300 bg-red-50 p-4 shadow-lg">
              <p className="text-sm font-semibold text-red-900">
                Delete {selectedCount} girl{selectedCount === 1 ? "" : "s"}?
              </p>
              <p className="mt-1 text-sm text-red-800">
                This permanently removes each girl&apos;s brand, artifacts,
                uploaded photos, day progress, and every prompt she wrote. Their
                login IDs won&apos;t be reused. This can&apos;t be undone.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <form action={deleteGirlsBulkAction}>
                  <input type="hidden" name="periodId" value={periodId} />
                  <input
                    type="hidden"
                    name="girlIds"
                    value={Array.from(selected).join(",")}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center rounded-full bg-red-700 text-white text-sm font-semibold px-4 py-2 hover:bg-red-800 transition"
                  >
                    Yes, delete {selectedCount} permanently
                  </button>
                </form>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="inline-flex items-center rounded-full border border-stone-300 bg-white text-sm font-semibold text-stone-700 px-4 py-2 hover:bg-stone-50 transition"
                >
                  Keep them
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-300 bg-white p-3 pl-4 shadow-lg">
              <p className="text-sm font-semibold text-stone-800">
                {selectedCount} selected
              </p>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="inline-flex items-center rounded-full bg-red-700 text-white text-sm font-semibold px-4 py-2 hover:bg-red-800 transition"
              >
                Delete selected
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
