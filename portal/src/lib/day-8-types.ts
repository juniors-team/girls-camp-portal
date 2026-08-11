export const MAX_IG_USERNAME_LEN = 30;
export const MAX_IG_CAPTION_LEN = 2200;

export const SUGGESTED_HASHTAGS = [
  "#GirlsCamp",
  "#GirlBoss",
  "#YoungFounder",
  "#MadeByMe",
  "#LaunchDay",
  "#BuildItLaunchIt",
  "#MyBrand",
  "#GirlPower",
];

export function defaultUsername(brandName: string | null): string {
  if (!brandName) return "";
  return brandName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, MAX_IG_USERNAME_LEN);
}

export function funLikeCount(girlId: string): number {
  let h = 0;
  for (let i = 0; i < girlId.length; i++) {
    h = ((h << 5) - h + girlId.charCodeAt(i)) | 0;
  }
  return 127 + (Math.abs(h) % 2312);
}

// ──────────────────────────────────────────────────────────────────
// Pitch prep (used by Day 9). Kept here because Day 9 imports from
// this module for backward compat.
// ──────────────────────────────────────────────────────────────────

export const PITCH_TARGET_SECONDS = 90;

export type PrepItem = {
  key: string;
  label: string;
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

export const PITCH_PREP_KEYS = ["memorized", "out-loud", "under-90"] as const;

export const ALL_PREP_KEYS: string[] = PREP_GROUPS.flatMap((g) =>
  g.items.map((i) => i.key)
);

export const PREP_ITEM_COUNT = ALL_PREP_KEYS.length;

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

export function pitchPrepReady(checked: string[]): boolean {
  const set = new Set(checked);
  return PITCH_PREP_KEYS.every((k) => set.has(k));
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${mm}:${ss.toString().padStart(2, "0")}`;
}
