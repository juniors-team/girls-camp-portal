/**
 * Day 2 — Brand Identity + Logo Builder shared types.
 * These describe the JSON shapes persisted on Brand fields.
 */

export const TONE_CHIPS_DEFAULT = [
  "warm",
  "bold",
  "calm",
  "playful",
  "sharp",
  "soft",
  "fierce",
  "dreamy",
  "honest",
  "witty",
  "quiet",
  "loud",
] as const;
export type ToneChip = (typeof TONE_CHIPS_DEFAULT)[number];

export const FEELING_CHIPS_DEFAULT = [
  "bold",
  "quiet",
  "playful",
  "soft",
  "fierce",
  "dreamy",
  "sharp",
  "warm",
  "loud",
  "honest",
  "weird",
  "cozy",
  "clever",
  "brave",
  "wild",
  "grounded",
] as const;
export type FeelingChip = (typeof FEELING_CHIPS_DEFAULT)[number];

export type AudienceDetail = {
  ageRange: string;
  caresAbout: string;
  spendsTimeAt: string;
};

export type ColorPalette = {
  main: string;
  accent1: string;
  accent2: string;
};

export type CustomChips = {
  tone: string[];
  feelingWords: string[];
};

export type LogoShape = "circle" | "square" | "badge" | "abstract" | "none";
export type LogoFontStyle = "serif" | "sans" | "script" | "mono" | "hand-drawn";
export type LogoContentType =
  | "initial"
  | "word"
  | "image"
  | "combo";

export type LogoConfig = {
  shape: LogoShape;
  includesImage: boolean;
  imageDescription: string;
  fontStyle: LogoFontStyle;
  contentType: LogoContentType;
  logoText: string;
};

/**
 * Free-text description of the extra brand-themed object she wants printed.
 * Used to drive a Gemini prompt → 3D-render image → Meshy → printable model.
 */
export const EXTRA_PRINT_MAX_LEN = 140;

export const HEX_RE = /^#[0-9A-F]{6}$/;

/**
 * Coerce any stored/typed hex value into a valid CSS color string.
 * coolors.co copies hex WITHOUT a leading "#" (e.g. "FF8494"), which is
 * invalid CSS and renders as transparent. This adds the "#", uppercases,
 * and returns "" for anything that isn't a 6-char hex.
 */
export function normalizeHex(v: unknown): string {
  if (typeof v !== "string") return "";
  const t = v.trim().replace(/^#/, "").toUpperCase();
  return /^[0-9A-F]{6}$/.test(t) ? `#${t}` : "";
}

/**
 * Read a stored brandColors JSON blob into a display-ready ColorPalette,
 * normalizing each value to a valid CSS hex. Empty/invalid slots fall back
 * to `fallback` (pass "" for editors that should keep empty inputs blank).
 * Central heal for legacy rows saved without a leading "#".
 */
export function readColorPalette(raw: unknown, fallback = "#000000"): ColorPalette {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  const pick = (k: "main" | "accent1" | "accent2") => normalizeHex(o?.[k]) || fallback;
  return { main: pick("main"), accent1: pick("accent1"), accent2: pick("accent2") };
}

/** Derive a brand name from raw Brand fields. Prefers Brand.name; falls
 *  back to the lead-name in Brand.description (before the first
 *  em-dash / en-dash / hyphen / colon). Returns null if neither yields
 *  something usable. Shared between Page A and Page B so the Gemini
 *  prompts always have the same name. */
export function deriveBrandName(
  brand: { name?: string | null; description?: string | null } | null
): string | null {
  if (!brand) return null;
  if (brand.name && brand.name.trim()) return brand.name.trim();
  const desc = brand.description?.trim();
  if (!desc) return null;
  const m = desc.match(/^([^—–\-:]{2,40}?)\s*[—–\-:]\s+/);
  if (m && m[1].trim().length >= 2) return m[1].trim();
  return null;
}
