/**
 * Day 5 — The Pitch (First Pass). Shared types + pure helpers.
 *
 * Day 5 closes Stage 3 (Production). It does two things:
 *   1. PITCH START — she turns the whole brand she's built into a
 *      90-second, 5-BULLET pitch (never a script — bullets she remembers,
 *      words she finds) plus a one-line tagline.
 *   2. LIGHT POLISH — she locks the final, official site URL (Brand.siteUrl),
 *      defaulting from the draft URL she published on Day 4.
 *
 * Persisted on Brand.pitchBullets (string[5]) + Brand.tagline (string).
 * No migration — both columns already exist.
 *
 * Pedagogy: bullets, not paragraphs. We hard-cap each bullet length so a
 * girl can't quietly write a script she'll then try to memorize and freeze on.
 */

import type { PromptContext } from "@/lib/prompt-builder/types";

// ──────────────────────────────────────────────────────────────────
// Constraints — short on purpose. A pitch bullet is a beat, not a speech.
// ──────────────────────────────────────────────────────────────────

export const PITCH_BULLET_COUNT = 5;
/** One bullet. Long enough for a real beat, short enough it can't become a script. */
export const MAX_BULLET_LEN = 140;
export const MAX_TAGLINE_LEN = 60;

// ──────────────────────────────────────────────────────────────────
// The 5-bullet arc.
//
// "3 things every pitch answers" (what · who · why it matters) expanded
// into a memorable 5-beat arc: Hook → What → Who → Why-different → Ask.
// Each slot is a labeled, prompted bullet — not a blank box — so an 8-13
// year old always knows what THIS beat is for.
// ──────────────────────────────────────────────────────────────────

export type PitchSlot = {
  /** Stable index key 0-4. */
  key: number;
  /** The beat name shown on the bullet. */
  label: string;
  /** Which of the 3 pitch questions this beat answers (for the teaching tie-in). */
  answers: "hook" | "what" | "who" | "why" | "ask";
  /** Rayda-voice helper under the label. Tone B (Coach). */
  helper: string;
  /** Faint example so she sees the SHAPE, never copies the words. */
  placeholder: string;
};

export const PITCH_SLOTS: PitchSlot[] = [
  {
    key: 0,
    label: "The hook",
    answers: "hook",
    helper: "One line that makes someone lean in. A question, a number, a bold claim.",
    placeholder: "Most kids have never owned anything they made. Mine fixes that.",
  },
  {
    key: 1,
    label: "What it is",
    answers: "what",
    helper: "Say what your brand makes or does. One sentence. No mystery.",
    placeholder: "[Brand] is a ___ that ___.",
  },
  {
    key: 2,
    label: "Who it's for",
    answers: "who",
    helper: "Name your one person. Not 'everyone' — the one who needs it most.",
    placeholder: "It's for ___ who ___.",
  },
  {
    key: 3,
    label: "Why it matters",
    answers: "why",
    helper: "What's different about yours? Why should they care about THIS one?",
    placeholder: "Other ___ do ___. Mine ___ instead.",
  },
  {
    key: 4,
    label: "The ask",
    answers: "ask",
    helper: "End with what you want them to do. Visit the site, try it, remember the name.",
    placeholder: "Come see it at ___. Then tell me what you'd build.",
  },
];

/** The teaching block — "every pitch answers 3 questions." */
export const PITCH_THREE_QUESTIONS: { q: string; helper: string }[] = [
  { q: "What is it?", helper: "What your brand makes or does — in one breath." },
  { q: "Who's it for?", helper: "The one person who needs it. Not everyone." },
  { q: "Why does it matter?", helper: "What makes yours worth remembering." },
];

// ──────────────────────────────────────────────────────────────────
// Hydration — defensive parse from Brand JSON columns.
// ──────────────────────────────────────────────────────────────────

/** Always returns an array of exactly PITCH_BULLET_COUNT strings. */
export function hydratePitchBullets(raw: unknown): string[] {
  const arr = Array.isArray(raw)
    ? raw.filter((x): x is string => typeof x === "string")
    : [];
  const out = arr.slice(0, PITCH_BULLET_COUNT);
  while (out.length < PITCH_BULLET_COUNT) out.push("");
  return out.map((s) => s.slice(0, MAX_BULLET_LEN));
}

/** A bullet counts as "filled" once it has real words. */
export function bulletFilled(s: string | undefined): boolean {
  return typeof s === "string" && s.trim().length >= 2;
}

/** How many of the 5 bullets have real content. */
export function filledBulletCount(bullets: string[]): number {
  return bullets.filter(bulletFilled).length;
}

// ──────────────────────────────────────────────────────────────────
// Rayda's pitch helper — the manual-paste ChatGPT prompt.
//
// This is the "aid in creating a pitch." It pours EVERYTHING she's built
// (name, what it is, audience, story, tone, colors, site URL) into a
// prompt she copies into ChatGPT. ChatGPT hands back 5 short bullets + a
// tagline she then edits in her own words. The portal never calls the API.
// ──────────────────────────────────────────────────────────────────

export function buildPitchHelperPrompt(ctx: PromptContext): string {
  const brand = ctx.brand ?? {};
  const name = brand.name?.trim() || "(unnamed brand)";
  const desc = brand.description?.trim() || "";
  const audience = brand.targetAudience?.trim() || "";
  const story = brand.brandStory?.trim() || "";
  const tone = (brand.tone ?? []).slice(0, 3).join(", ");
  const feelings = (brand.feelingWords ?? []).slice(0, 3).join(", ");
  const url = brand.siteUrl?.trim() || brand.siteUrlDraft?.trim() || "";
  const age = ctx.girl.age;

  const lines: string[] = [];
  lines.push(
    `Help me write a 90-second pitch for my brand. I'm a young founder${
      age ? ` (I'm ${age})` : ""
    } and I'll be saying this OUT LOUD to a room.`
  );
  lines.push("");
  lines.push("MY BRAND");
  lines.push(`- Name: ${name}`);
  if (desc) lines.push(`- What it is: ${desc}`);
  if (audience) lines.push(`- Who it's for: ${audience}`);
  if (story) lines.push(`- Why I started it: ${story}`);
  if (tone) lines.push(`- Tone: ${tone}`);
  if (feelings) lines.push(`- Feeling words: ${feelings}`);
  if (url) lines.push(`- My site: ${url}`);
  lines.push("");
  lines.push("WHAT I NEED");
  lines.push(
    "Give me my pitch as exactly 5 SHORT BULLETS — not a script, not paragraphs. Each bullet is one line I can remember, then say in my own words. The 5 bullets, in order:"
  );
  lines.push("1. The hook — one line that makes people lean in");
  lines.push("2. What it is — what my brand makes or does");
  lines.push("3. Who it's for — my one person");
  lines.push("4. Why it matters — what makes mine different");
  lines.push("5. The ask — what I want them to do next");
  lines.push("");
  lines.push("Then give me ONE tagline — 6 words or fewer.");
  lines.push("");
  lines.push("RULES");
  lines.push("- Bullets, never a script. Short. Sound like a real kid, not a brochure.");
  lines.push("- No fancy business words I wouldn't say out loud.");
  lines.push("- Use my brand's real details above — don't make up new ones.");

  return lines.join("\n");
}
