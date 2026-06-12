"use client";

import { useState } from "react";
import "./chip-cloud.css";

type Props = {
  /** Default chip set shown to all girls. */
  defaults: readonly string[];
  /** Chips this girl has added before. */
  customChips?: string[];
  /** Currently picked chips (controlled). */
  value: string[];
  /** Called when picks change. */
  onChange: (next: string[]) => void;
  /** Max picks. Default 3. */
  maxSelect?: number;
  /** Fires when she adds a new custom chip — caller persists it. */
  onAddCustom?: (chip: string) => void;
  /** Show the "+ Add your own" input. Default true. */
  allowCustom?: boolean;
  /** Read-only after Day completion. */
  disabled?: boolean;
};

/**
 * Reusable chip cloud — pick up to N chips from a default set plus any
 * the girl has added before. Inline "+ Add your own" turns typed words
 * into chips she can pick (and persist via onAddCustom).
 */
export function ChipCloud({
  defaults,
  customChips = [],
  value,
  onChange,
  maxSelect = 3,
  onAddCustom,
  allowCustom = true,
  disabled = false,
}: Props) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Merge defaults + customs, dedup while preserving order.
  const all = Array.from(new Set([...defaults, ...customChips]));

  function toggle(chip: string) {
    if (disabled) return;
    if (value.includes(chip)) {
      onChange(value.filter((c) => c !== chip));
      setError(null);
      return;
    }
    if (value.length >= maxSelect) {
      setError(`Pick ${maxSelect} only — tap one to swap it out first.`);
      return;
    }
    onChange([...value, chip]);
    setError(null);
  }

  function addCustom() {
    const v = draft.trim().toLowerCase();
    if (!v) return;
    if (v.length > 20) {
      setError("Keep custom chips under 20 chars.");
      return;
    }
    if (!/^[a-z0-9 -]+$/.test(v)) {
      setError("Letters, numbers, spaces, dashes only.");
      return;
    }
    if (all.includes(v)) {
      // Already exists — just pick it (if not at cap)
      toggle(v);
      setDraft("");
      return;
    }
    onAddCustom?.(v);
    // Auto-select the new chip if there's room
    if (value.length < maxSelect) {
      onChange([...value, v]);
    }
    setDraft("");
    setError(null);
  }

  return (
    <div className="cc-shell">
      <div className="cc-row" role="group" aria-label="Choose chips">
        {all.map((chip) => {
          const picked = value.includes(chip);
          return (
            <button
              key={chip}
              type="button"
              role="checkbox"
              aria-checked={picked}
              disabled={disabled}
              className={`cc-chip${picked ? " is-picked" : ""}`}
              onClick={() => toggle(chip)}
            >
              {chip}
              {picked && (
                <span className="cc-num" aria-hidden>
                  {value.indexOf(chip) + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {allowCustom && !disabled && (
        <div className="cc-add-row">
          <input
            type="text"
            className="cc-add-input"
            placeholder="+ Add your own"
            value={draft}
            maxLength={20}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
          />
          <button
            type="button"
            className="cc-add-btn"
            onClick={addCustom}
            disabled={!draft.trim()}
          >
            Add
          </button>
        </div>
      )}

      <div className="cc-foot">
        <span className="cc-count">
          {value.length} / {maxSelect} picked
        </span>
        {error && (
          <span className="cc-error" role="alert">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
