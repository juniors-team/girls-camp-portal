/**
 * Day 4 — Go Live on Replit.
 *
 * Day 3 produced exported Google Stitch code (Brand.stitchCode). Day 4 is
 * the bridge from "a design that looks like an app" to "a real link anyone
 * can open": she pastes that code into Replit, gives the Replit Agent a
 * little brand context, presses Run, and publishes. We capture her live
 * URL (Brand.siteUrlDraft) + a screenshot (Artifact day=4).
 *
 * Like every other day, the portal NEVER calls an AI API. It hands her the
 * code she already saved and a ready-to-paste context blurb; she does the
 * pasting in Replit.
 */

import { thirdPageName, type BrandKind } from "@/lib/day-3-types";
import type { PromptContext } from "@/lib/prompt-builder/types";

export const REPLIT_URL = "https://replit.com";
export const STITCH_URL = "https://stitch.withgoogle.com";

/** The 4 steps of Day 4, in order. Drives the step bar in the view. */
export const DAY4_STEP_TITLES = [
  "Grab your code",
  "Open Replit",
  "Paste + give it context",
  "While it builds",
  "Publish your live link",
] as const;

export const DAY4_STEP_COUNT = DAY4_STEP_TITLES.length;

/** Coerce ctx.brand.siteStructure.brandKind to a Day-3 BrandKind. */
function brandKindFromCtx(ctx: PromptContext): BrandKind | null {
  // Read as a raw string — the runtime value can be "app" (from Day 1's
  // worldDump) even though ctx's type union doesn't list it.
  const k = (ctx.brand?.siteStructure?.brandKind ?? null) as string | null;
  if (k === "product" || k === "service" || k === "app" || k === "community") {
    return k;
  }
  // ctx allows "event"/"creator" historically — fold those into community.
  if (k === "event" || k === "creator") return "community";
  return null;
}

/**
 * Build the short brand-context message she pastes into the Replit Agent
 * BEFORE her code, so the AI keeps her design but turns it into a real,
 * runnable, publishable website. Tight + concrete — Replit Agents do
 * better with a few specific facts than a wall of text.
 */
export function buildReplitContext(
  ctx: PromptContext,
  brandName?: string
): string {
  const brand = ctx.brand ?? {};
  const name =
    (brandName ?? "").trim() || (brand.name ?? "").trim() || "My brand";
  const what = (brand.description ?? "").trim();
  const audience =
    (brand.targetAudience ?? "").trim() ||
    (brand.audienceDetail?.ageRange ?? "").trim();
  const tone = (brand.tone ?? []).filter(Boolean).slice(0, 3).join(", ");
  const kind = brandKindFromCtx(ctx);
  const thirdPage = thirdPageName(kind);

  const lines: string[] = [];
  lines.push(
    `Hi! I'm building the website for my brand. After this message I'll paste my exported design code. Please keep my design and styling, and turn it into a real, working website I can publish — don't redesign it.`
  );
  lines.push("");
  lines.push(`Brand name: ${name}`);
  if (what) lines.push(`What it is: ${what}`);
  if (audience) lines.push(`Who it's for: ${audience}`);
  if (tone) lines.push(`The feeling I want: ${tone}`);
  lines.push(`My pages: Home, Brand Story, ${thirdPage}`);
  lines.push("");
  lines.push(
    `Make it run as a multi-page site, keep my colors and layout, and give me a link I can share. Here is my code:`
  );

  return lines.join("\n");
}

/** True if the string is a usable http(s) link. */
export function isValidSiteUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  try {
    const u = new URL(v.includes("://") ? v : `https://${v}`);
    return (
      (u.protocol === "http:" || u.protocol === "https:") &&
      u.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

/** Add https:// if she pasted a bare host, and trim. */
export function normalizeSiteUrl(value: string): string {
  const v = value.trim();
  if (!v) return "";
  return v.includes("://") ? v : `https://${v}`;
}

/** Looks like a Replit-published link? Soft signal only — never blocks. */
export function looksLikeReplit(value: string): boolean {
  return /replit\.app|repl\.co|replit\.dev/i.test(value);
}
