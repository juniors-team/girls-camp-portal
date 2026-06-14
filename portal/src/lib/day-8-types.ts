/**
 * Day 8 — "Stage It" (Stage 5 · Pitch). Shared types + pure helpers.
 *
 * Day 8 is a LIGHT, finalize-everything day. Nothing new is generated:
 *   1. RECAP — her 5 pitch bullets + tagline from Day 5 (read-only here).
 *   2. PRACTICE — a 90-second timer + an in-browser recorder so she can
 *      hear her own voice and tone. The recording is practice-only; it is
 *      never uploaded or saved (kid-privacy + "completely light").
 *   3. PREP — a demo-day checklist: her pitch is by heart, and her booth
 *      (shadow box + scrapbook pages + 3D model) is ready for Day 9.
 *
 * Persisted on Brand.demoChecklist (string[] of checked item keys).
 *
 * Pedagogy: Day 8 closes the gap between "I made it" and "I can show it."
 * The checklist is the founder's own pre-flight — she owns whether she's
 * ready, item by item, in her own words.
 */

/** The pitch target every founder rehearses against. Same 90s as Day 5. */
export const PITCH_TARGET_SECONDS = 90;

// ──────────────────────────────────────────────────────────────────
// The demo-prep checklist.
//
// Two groups so the cognitive load stays small: first her PITCH (the
// thing she says), then her BOOTH (the thing she shows). Each item is a
// plain, first-person statement an 8-13 year old can honestly check.
// ──────────────────────────────────────────────────────────────────

export type PrepItem = {
  /** Stable key persisted in Brand.demoChecklist. Never reuse/rename. */
  key: string;
  /** First-person, checkable statement. */
  label: string;
  /** Rayda-voice nudge under the label. */
  hint: string;
};

export type PrepGroup = {
  title: string;
  items: PrepItem[];
};

export const PREP_GROUPS: PrepGroup[] = [
  {
    title: "Your pitch",
    items: [
      {
        key: "memorized",
        label: "I know my pitch by heart",
        hint: "All 5 bullets — no reading off the card.",
      },
      {
        key: "out-loud",
        label: "I said it out loud 3 times",
        hint: "Standing up, real voice, like it's the day.",
      },
      {
        key: "under-90",
        label: "It fits in 90 seconds",
        hint: "Use the timer above. Land it before the buzzer.",
      },
    ],
  },
  {
    title: "Your booth",
    items: [
      {
        key: "shadow-box",
        label: "My shadow box is built",
        hint: "Your brand's story, layered inside the box.",
      },
      {
        key: "scrapbook",
        label: "My scrapbook pages are done",
        hint: "Logo, colors, sketches — glued in.",
      },
      {
        key: "model",
        label: "My 3D model is in place",
        hint: "Your printed piece, sitting in the box.",
      },
      {
        key: "name-card",
        label: "My name + tagline are on the table",
        hint: "So everyone knows whose booth this is.",
      },
      {
        key: "packed",
        label: "Everything's packed for tomorrow",
        hint: "One bag. Ready to walk in a founder.",
      },
    ],
  },
];

/** The 3 pitch-practice keys — the core of Day 8. Submit needs all three. */
export const PITCH_PREP_KEYS = ["memorized", "out-loud", "under-90"] as const;

/** Every valid checklist key, flattened (for hydrate validation). */
export const ALL_PREP_KEYS: string[] = PREP_GROUPS.flatMap((g) =>
  g.items.map((i) => i.key)
);

export const PREP_ITEM_COUNT = ALL_PREP_KEYS.length;

/**
 * Coerce stored JSON → a clean set of valid, de-duped checklist keys.
 * Drops anything unknown so a renamed/removed item never lingers.
 */
export function hydrateChecklist(raw: unknown): string[] {
  const arr = Array.isArray(raw) ? raw : [];
  const valid = new Set(ALL_PREP_KEYS);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of arr) {
    if (typeof v === "string" && valid.has(v) && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

/** True once every pitch-practice item is checked — the submit gate. */
export function pitchPrepReady(checked: string[]): boolean {
  const set = new Set(checked);
  return PITCH_PREP_KEYS.every((k) => set.has(k));
}

/** mm:ss for the practice timer. Caps the minutes display defensively. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${mm}:${ss.toString().padStart(2, "0")}`;
}
