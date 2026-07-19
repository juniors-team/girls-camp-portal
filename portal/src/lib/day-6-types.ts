/**
 * Day 6 — The Story. Shared types + pure helpers.
 *
 * Day 6 opens Stage 4 (Marketing). The girl turns the brand she's already
 * built into a 15-second video AD, in three moves:
 *   1. AD IDEA — the 4 marketing concepts every ad answers: who it's for,
 *      one feeling, one message, one action. Pre-seeded from her brand.
 *   2. AI PLAN — one ChatGPT paste turns the idea into a keyframe CHAIN:
 *      a vivid image prompt per PICTURE + a caption + motion per SCENE.
 *   3. STORYBOARD — the parsed chain, lightly editable.
 *
 * The keyframe chain (see content/STAGE_4_PRD.md §2): the ad is made of
 * still PICTURES + the MOTION between them. N scenes need N+1 pictures, and
 * each scene's END picture is reused as the next scene's START picture, so
 * the whole ad flows as one continuous shot. Day 7 makes the pictures
 * (Gemini), animates each scene start→end (Magnific), and cuts it (CapCut).
 *
 * Persisted on Brand.adIdea (Json) + Brand.adPlan (String, raw paste) +
 * Brand.adStoryboard (Json). The portal NEVER calls an AI API — it builds
 * the prompt, she pastes it into ChatGPT, she pastes the plan back.
 */

import type { PromptContext } from "@/lib/prompt-builder/types";
import { FEELING_CHIPS_DEFAULT } from "@/lib/day-2-types";

// ──────────────────────────────────────────────────────────────────
// Constraints — short on purpose. An ad says one thing, not five.
// ──────────────────────────────────────────────────────────────────

export const MAX_AUDIENCE_LEN = 200;
export const MAX_FEELING_LEN = 40;
export const MAX_MESSAGE_LEN = 120;
export const MAX_ACTION_LEN = 60;
/** Optional free-text: her own idea for the 15-second ad, in her words. */
export const MAX_CONCEPT_LEN = 400;

export const MAX_IMAGE_PROMPT_LEN = 600;
export const MAX_CAPTION_LEN = 120;
export const MAX_MOTION_LEN = 200;
export const MAX_TITLE_LEN = 40;
export const MAX_PLAN_LEN = 4000;

/** How many pictures she can make. 4 frames = 3 scenes (the minimum for a
 *  real ad); up to 8 = 7 scenes. */
export const PICTURE_COUNTS = [4, 5, 6, 7, 8] as const;
export type PictureCount = (typeof PICTURE_COUNTS)[number];
export const DEFAULT_PICTURE_COUNT: PictureCount = 4;
export const MAX_PICTURE_COUNT = 8;

/** Floors enforced at submit. scenes always === keyframes - 1. */
export const MIN_KEYFRAMES = 4;
export const MIN_SCENES = 3;

// ──────────────────────────────────────────────────────────────────
// The ad idea — the 4 marketing concepts, framed as 4 taps.
// ──────────────────────────────────────────────────────────────────

export type AdIdea = {
  /** One real person it's for. Seeded from Brand.targetAudience. */
  audience: string;
  /** The single feeling the ad should leave. Seeded from feelingWords. */
  feeling: string;
  /** The one thing to remember. Seeded from tagline / description. */
  message: string;
  /** What she wants the viewer to DO. Seeded by brand kind. */
  action: string;
  /** OPTIONAL — her own idea for the 15-sec ad, in her own words. When set,
   *  the AI plan is built around it. Never required to submit. */
  concept: string;
  /** ISO timestamp, set on first save (server-side). */
  decidedAt: string;
};

export const EMPTY_AD_IDEA: AdIdea = {
  audience: "",
  feeling: "",
  message: "",
  action: "",
  concept: "",
  decidedAt: "",
};

/** The 4 concepts, in order, with Rayda-voice helpers (Tone B · Coach). */
export const AD_IDEA_FIELDS: {
  key: keyof Omit<AdIdea, "decidedAt">;
  label: string;
  question: string;
  helper: string;
  max: number;
}[] = [
  {
    key: "audience",
    label: "Who's it for?",
    question: "Who's this ad for?",
    helper: "One real person — picture her. Not 'everyone'.",
    max: MAX_AUDIENCE_LEN,
  },
  {
    key: "feeling",
    label: "What feeling?",
    question: "What should she feel?",
    helper: "Pick the one feeling the ad leaves behind.",
    max: MAX_FEELING_LEN,
  },
  {
    key: "message",
    label: "One message",
    question: "If she remembers ONE thing — what is it?",
    helper: "One short line. The thing she'd repeat to a friend.",
    max: MAX_MESSAGE_LEN,
  },
  {
    key: "action",
    label: "The action",
    question: "What should she DO after?",
    helper: "One action. Visit, follow, join, shop, book.",
    max: MAX_ACTION_LEN,
  },
];

/** Brand-kind → the action verb we suggest first. brandKind lives on
 *  Brand.siteStructure.brandKind (set Day 3). */
export function actionForKind(kind: string | null | undefined): string {
  switch (kind) {
    case "product":
      return "Shop it";
    case "community":
      return "Join us";
    case "service":
      return "Book a spot";
    case "event":
      return "Get tickets";
    case "creator":
      return "Follow along";
    default:
      return "Visit the site";
  }
}

/** Action chips offered in the picker. The kind-suggested one is surfaced
 *  first by the view; this is the generic shared set. */
export const ACTION_CHIPS = [
  "Visit the site",
  "Follow along",
  "Shop it",
  "Join us",
  "Get tickets",
  "Book a spot",
  "Tell a friend",
] as const;

/** Feeling chips for the picker: her brand's own feelings first, then the
 *  shared catalog, de-duplicated. */
export function feelingChoices(brandFeelings: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const f of [...brandFeelings, ...FEELING_CHIPS_DEFAULT]) {
    const t = f.trim();
    if (!t || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(t);
  }
  return out;
}

// ──────────────────────────────────────────────────────────────────
// Hydration — defensive parse of Brand.adIdea from the DB.
// ──────────────────────────────────────────────────────────────────

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

export function hydrateAdIdea(raw: unknown): AdIdea {
  const o = raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
  return {
    audience: str(o.audience, MAX_AUDIENCE_LEN),
    feeling: str(o.feeling, MAX_FEELING_LEN),
    message: str(o.message, MAX_MESSAGE_LEN),
    action: str(o.action, MAX_ACTION_LEN),
    concept: str(o.concept, MAX_CONCEPT_LEN),
    decidedAt: typeof o.decidedAt === "string" ? o.decidedAt : "",
  };
}

/** All 4 concepts have real content. */
export function adIdeaComplete(idea: AdIdea): boolean {
  return (
    idea.audience.trim().length >= 2 &&
    idea.feeling.trim().length >= 1 &&
    idea.message.trim().length >= 2 &&
    idea.action.trim().length >= 2
  );
}

/** Seed an idea from the brand she already built. Blank fields she'll fill. */
export function seedAdIdea(ctx: PromptContext): AdIdea {
  const brand = ctx.brand ?? {};
  const feeling = (brand.feelingWords ?? [])[0] ?? "";
  const message =
    (brand.tagline?.trim() || brand.description?.trim() || "").slice(
      0,
      MAX_MESSAGE_LEN
    );
  return {
    audience: (brand.targetAudience?.trim() ?? "").slice(0, MAX_AUDIENCE_LEN),
    feeling: feeling.slice(0, MAX_FEELING_LEN),
    message,
    action: actionForKind(brand.siteStructure?.brandKind),
    concept: "",
    decidedAt: "",
  };
}

// ──────────────────────────────────────────────────────────────────
// The keyframe chain — pictures + the scenes (motion) between them.
// ──────────────────────────────────────────────────────────────────

export type Keyframe = {
  /** Stable id, "kf1".. */
  id: string;
  /** Short human label, e.g. "Opening". ChatGPT-written. */
  title: string;
  /** The Gemini (Nano Banana) image prompt. ChatGPT-written, editable. */
  imagePrompt: string;
};

export type Scene = {
  /** Stable id, "sc1".. */
  id: string;
  /** Words on screen for this beat. */
  caption: string;
  /** The Magnific image→video motion line. */
  motion: string;
};

export type AdStoryboard = {
  keyframes: Keyframe[];
  scenes: Scene[];
  // INVARIANT: scenes.length === keyframes.length - 1.
  // Scene i animates keyframes[i] (start) → keyframes[i+1] (end).
  // keyframes[i+1] is therefore Scene i's END and Scene i+1's START.
};

export const EMPTY_STORYBOARD: AdStoryboard = { keyframes: [], scenes: [] };

/** Build an empty, correctly-sized scaffold for a given picture count. Used
 *  as the fallback when the ChatGPT plan can't be parsed — she (or her squad
 *  lead) fills the prompts in by hand from the ChatGPT output. */
export function makeEmptyStoryboard(pictureCount: number): AdStoryboard {
  const n = Math.max(MIN_KEYFRAMES, Math.min(MAX_PICTURE_COUNT, Math.floor(pictureCount) || MIN_KEYFRAMES));
  const keyframes: Keyframe[] = Array.from({ length: n }, (_, i) => ({
    id: `kf${i + 1}`,
    title: `Picture ${i + 1}`,
    imagePrompt: "",
  }));
  const scenes: Scene[] = Array.from({ length: n - 1 }, (_, i) => ({
    id: `sc${i + 1}`,
    caption: "",
    motion: "",
  }));
  return { keyframes, scenes };
}

/** Defensive parse of Brand.adStoryboard from the DB. Returns a structurally
 *  valid storyboard (scenes === keyframes-1) or null if there's nothing real. */
export function hydrateStoryboard(raw: unknown): AdStoryboard | null {
  const o = raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : null;
  if (!o) return null;
  const kfRaw = Array.isArray(o.keyframes) ? o.keyframes : [];
  const scRaw = Array.isArray(o.scenes) ? o.scenes : [];

  const keyframes: Keyframe[] = kfRaw.flatMap((k, i) => {
    const ko = k && typeof k === "object" ? (k as Record<string, unknown>) : null;
    if (!ko) return [];
    return [
      {
        id: typeof ko.id === "string" ? ko.id : `kf${i + 1}`,
        title: str(ko.title, MAX_TITLE_LEN) || `Picture ${i + 1}`,
        imagePrompt: str(ko.imagePrompt, MAX_IMAGE_PROMPT_LEN),
      },
    ];
  });
  if (keyframes.length < MIN_KEYFRAMES) return null;

  let scenes: Scene[] = scRaw.flatMap((s, i) => {
    const so = s && typeof s === "object" ? (s as Record<string, unknown>) : null;
    if (!so) return [];
    return [
      {
        id: typeof so.id === "string" ? so.id : `sc${i + 1}`,
        caption: str(so.caption, MAX_CAPTION_LEN),
        motion: str(so.motion, MAX_MOTION_LEN),
      },
    ];
  });
  // Enforce the invariant — pad or trim scenes to keyframes-1.
  const want = keyframes.length - 1;
  if (scenes.length > want) scenes = scenes.slice(0, want);
  while (scenes.length < want) {
    scenes.push({ id: `sc${scenes.length + 1}`, caption: "", motion: "" });
  }
  return { keyframes, scenes };
}

/** Structurally ready to submit: ≥4 frames, scenes = frames-1, ≥3 scenes. */
export function storyboardReady(sb: AdStoryboard | null): boolean {
  if (!sb) return false;
  return (
    sb.keyframes.length >= MIN_KEYFRAMES &&
    sb.scenes.length === sb.keyframes.length - 1 &&
    sb.scenes.length >= MIN_SCENES
  );
}

// ──────────────────────────────────────────────────────────────────
// buildAdPlanPrompt — the ChatGPT prompt that writes the keyframe chain.
//
// This is the load-bearing builder: ChatGPT writes every PICTURE's image
// prompt + each SCENE's caption + motion. The OUTPUT FORMAT block forces a
// rigid, parseable shape so parseAdPlan() can rebuild the storyboard. The
// chain rule (each scene's end picture = next scene's start picture) is
// stated plainly so the pictures connect and the ad flows without cuts.
// ──────────────────────────────────────────────────────────────────

export function buildAdPlanPrompt(
  ctx: PromptContext,
  idea: AdIdea,
  pictureCount: number
): string {
  const brand = ctx.brand ?? {};
  const n = Math.max(MIN_KEYFRAMES, Math.min(MAX_PICTURE_COUNT, Math.floor(pictureCount) || MIN_KEYFRAMES));
  const scenes = n - 1;
  const name = brand.name?.trim() || "(unnamed brand)";
  const desc = brand.description?.trim() || "";
  const colors = brand.brandColors;
  const tone = (brand.tone ?? []).slice(0, 3).join(", ");
  const kind = brand.siteStructure?.brandKind ?? "";
  const url = brand.siteUrl?.trim() || brand.siteUrlDraft?.trim() || "";
  const age = ctx.girl.age;

  const L: string[] = [];
  L.push(
    `Help me plan a 15-second video ad. I'm a young founder${
      age ? ` (I'm ${age})` : ""
    } — keep it simple and concrete, written for me to use.`
  );
  L.push("");
  L.push("MY BRAND");
  L.push(`- Name: ${name}`);
  if (desc) L.push(`- What it is: ${desc}`);
  if (kind) L.push(`- Kind of brand: ${kind}`);
  if (colors?.main) {
    L.push(
      `- Brand colors: ${[colors.main, colors.accent1, colors.accent2]
        .filter(Boolean)
        .join(", ")}`
    );
  }
  if (tone) L.push(`- Tone: ${tone}`);
  if (url) L.push(`- My site: ${url}`);
  L.push("");
  L.push("MY AD IDEA");
  L.push(`- Who it's for: ${idea.audience.trim()}`);
  L.push(`- The feeling: ${idea.feeling.trim()}`);
  L.push(`- The one message: ${idea.message.trim()}`);
  L.push(`- What they should do: ${idea.action.trim()}`);
  if (idea.concept?.trim()) {
    L.push("");
    L.push("MY OWN IDEA FOR THE AD (build the storyboard around this — it's what I picture):");
    L.push(idea.concept.trim());
  }
  L.push("");
  L.push("HOW THE AD IS BUILT");
  L.push(
    `The ad = ${n} pictures + ${scenes} scenes. Each scene is the movement between two pictures, ` +
      `and the last picture of a scene is the first of the next — one connected chain, no cuts.`
  );
  L.push("");
  L.push("GIVE IT BACK IN EXACTLY THIS FORMAT (one line each, keep the | bars):");
  for (let i = 1; i <= n; i++) {
    const cont = i === 1 ? "" : " — must visually continue from the picture before";
    L.push(
      `PICTURE ${i} | <short title> | <image prompt: one vivid sentence describing the still picture in my brand colors, vertical 9:16, no text in the image${cont}>`
    );
  }
  for (let i = 1; i <= scenes; i++) {
    L.push(
      `SCENE ${i} | caption: <8 words or fewer on screen> | motion: <how picture ${i} moves into picture ${i + 1}>`
    );
  }
  L.push("");
  L.push("RULES");
  L.push(`- Brand colors in every picture; no text inside them (I add words later).`);
  L.push(`- Each picture continues from the one before.`);
  L.push(`- Keep the feeling "${idea.feeling.trim()}" the whole way through.`);
  L.push(`- Captions 8 words or fewer; the last is my action: "${idea.action.trim()}".`);
  L.push(`- Use my real details above; don't invent new ones.`);

  return L.join("\n");
}

// ──────────────────────────────────────────────────────────────────
// parseAdPlan — tolerant parser for the ChatGPT output.
//
// Splits on "PICTURE n | ..." and "SCENE n | ..." lines, ignoring markdown
// noise (bold, bullets, numbering). Returns a valid storyboard or null on a
// miss (the view then falls back to an editable empty scaffold).
// ──────────────────────────────────────────────────────────────────

/** Strip leading markdown noise: bullets, bold, numbering, quotes. */
function clean(line: string): string {
  return line
    .replace(/^[\s>*_`#-]+/, "")
    .replace(/\*\*/g, "")
    .replace(/^\d+[.)]\s*/, "")
    .trim();
}

/** Pull "<label>: value" out of a fragment; falls back to the whole fragment. */
function labelled(fragment: string, label: string): string {
  const re = new RegExp(`${label}\\s*[:\\-]\\s*(.+)`, "i");
  const m = fragment.match(re);
  return (m ? m[1] : fragment).trim();
}

export function parseAdPlan(raw: string): AdStoryboard | null {
  if (!raw || typeof raw !== "string") return null;

  const keyMap = new Map<number, Keyframe>();
  const sceneMap = new Map<number, Scene>();

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = clean(rawLine);
    if (!line) continue;

    const pic = line.match(/^PICTURE\s*(\d+)\s*[|:–-]\s*(.+)$/i);
    if (pic) {
      const idx = parseInt(pic[1], 10);
      const parts = pic[2].split("|").map((p) => p.trim());
      // Forms: "title | prompt" | just "prompt" | "title | prompt | extra".
      let title = "";
      let imagePrompt = "";
      if (parts.length >= 2) {
        title = parts[0];
        imagePrompt = parts.slice(1).join(" ").trim();
      } else {
        imagePrompt = parts[0];
      }
      keyMap.set(idx, {
        id: `kf${idx}`,
        title: (title || `Picture ${idx}`).slice(0, MAX_TITLE_LEN),
        imagePrompt: imagePrompt.slice(0, MAX_IMAGE_PROMPT_LEN),
      });
      continue;
    }

    const sc = line.match(/^SCENE\s*(\d+)\s*[|:–-]\s*(.+)$/i);
    if (sc) {
      const idx = parseInt(sc[1], 10);
      const parts = sc[2].split("|").map((p) => p.trim()).filter(Boolean);
      let caption = "";
      let motion = "";
      if (parts.length >= 2) {
        caption = labelled(parts[0], "caption");
        motion = labelled(parts[1], "motion");
      } else if (parts.length === 1) {
        caption = labelled(parts[0], "caption");
      }
      sceneMap.set(idx, {
        id: `sc${idx}`,
        caption: caption.slice(0, MAX_CAPTION_LEN),
        motion: motion.slice(0, MAX_MOTION_LEN),
      });
      continue;
    }
  }

  // Take a contiguous run of pictures starting at 1.
  const keyframes: Keyframe[] = [];
  for (let i = 1; keyMap.has(i); i++) keyframes.push(keyMap.get(i)!);
  if (keyframes.length < MIN_KEYFRAMES) return null;

  // Scenes must be exactly keyframes-1; pull what we have, pad blanks.
  const want = keyframes.length - 1;
  const scenes: Scene[] = [];
  for (let i = 1; i <= want; i++) {
    scenes.push(
      sceneMap.get(i) ?? { id: `sc${i}`, caption: "", motion: "" }
    );
  }
  return { keyframes, scenes };
}

// ──────────────────────────────────────────────────────────────────
// buildFrameImagePrompt — fallback Gemini prompt for a keyframe whose own
// imagePrompt is empty (parse miss, or she cleared it). Primary prompts come
// straight from ChatGPT (keyframe.imagePrompt). Day 7 uses keyframePrompt().
// ──────────────────────────────────────────────────────────────────

export function buildFrameImagePrompt(
  ctx: PromptContext,
  keyframe: Keyframe
): string {
  const brand = ctx.brand ?? {};
  const colors = brand.brandColors;
  const palette = colors?.main
    ? [colors.main, colors.accent1, colors.accent2].filter(Boolean).join(", ")
    : "";
  const tone = (brand.tone ?? []).slice(0, 3).join(", ");
  const what = keyframe.title?.trim() || "a key moment in my brand's ad";

  const L: string[] = [];
  L.push(`A still picture for my brand's video ad: ${what}.`);
  if (palette) L.push(`Use these as the actual colors: ${palette}.`);
  if (tone) L.push(`Tone: ${tone}.`);
  L.push(`Vertical 9:16. Clean, modern, ad-quality. No text in the image.`);
  return L.join(" ");
}

/** The prompt the girl actually copies for a keyframe on Day 7: her
 *  ChatGPT-written one if present, else the templated fallback. */
export function keyframePrompt(ctx: PromptContext, keyframe: Keyframe): string {
  return keyframe.imagePrompt?.trim() || buildFrameImagePrompt(ctx, keyframe);
}

// ──────────────────────────────────────────────────────────────────
// buildStoryboardImagePrompt — the WHOLE storyboard as one Popcorn prompt.
//
// Higgsfield Popcorn (higgsfield.ai/popcorn) is a storyboard generator: one
// paste → all the connected frames at once, with a consistent character and
// style. So instead of N separate Gemini trips (one per frame), the girl
// copies every frame's prompt in order — with the brand context up top and
// the "each frame continues from the last" chain rule — and Popcorn makes the
// full strip. Each returned frame still uploads into its own slot.
// ──────────────────────────────────────────────────────────────────

export function buildStoryboardImagePrompt(
  ctx: PromptContext,
  storyboard: AdStoryboard
): string {
  const brand = ctx.brand ?? {};
  const colors = brand.brandColors;
  const palette = colors?.main
    ? [colors.main, colors.accent1, colors.accent2].filter(Boolean).join(", ")
    : "";
  const tone = (brand.tone ?? []).slice(0, 3).join(", ");
  const n = storyboard.keyframes.length;

  const L: string[] = [];
  L.push(
    `A ${n}-frame storyboard for my brand's video ad. Make ${n} connected frames in order — ` +
      `same character and same style all the way through, each frame continuing from the one before, no cuts.`
  );
  if (palette) L.push(`Brand colors to use in every frame: ${palette}.`);
  if (tone) L.push(`Keep this feeling throughout: ${tone}.`);
  L.push(`Every frame vertical 9:16. No text inside the images.`);
  L.push("");
  L.push("THE FRAMES:");
  storyboard.keyframes.forEach((kf, i) => {
    const title = kf.title?.trim();
    L.push(`Frame ${i + 1}${title ? ` (${title})` : ""}: ${keyframePrompt(ctx, kf)}`);
  });

  return L.join("\n");
}
