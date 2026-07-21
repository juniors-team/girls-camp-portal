/**
 * Day 7 — The Ad. Shared types + pure helpers.
 *
 * Day 7 closes Stage 4 (Marketing). She takes the keyframe chain she
 * storyboarded on Day 6 and makes the actual 15-second ad:
 *   1. PICTURES — generate each keyframe image in Gemini (Nano Banana).
 *   2. SCENES   — animate each scene in Magnific with its START + END frame
 *      (the end of one scene is the start of the next — one flowing shot).
 *   3. JOIN     — assemble the clips in CapCut from a shot list.
 *   4. UPLOAD   — the finished video (or a poster fallback).
 *
 * The portal stores the keyframe images (ad-keyframe Artifacts) and the
 * final ad (ad-video, or ad-poster). It never stores the in-between Magnific
 * clips — those live on her device until CapCut joins them.
 */

import type { PromptContext } from "@/lib/prompt-builder/types";
import type { AdStoryboard, Scene, Keyframe, AdIdea } from "@/lib/day-6-types";

// ──────────────────────────────────────────────────────────────────
// External tools.
// ──────────────────────────────────────────────────────────────────

export const GEMINI_URL = "https://gemini.google.com/";
export const HIGGSFIELD_POPCORN_URL = "https://higgsfield.ai/popcorn";
export const MAGNIFIC_URL = "https://www.magnific.com/app/ai-video-generator";
// Opens the CapCut web editor workspace directly (a new custom project).
export const CAPCUT_URL =
  "https://www.capcut.com/editor?from_page=work_space&__action_from=my_draft&position=my_draft&enter_from=create_new&scenario=custom";
// The web editor — girls log in here and put their clips together.
export const CAPCUT_LOGIN_URL = "https://www.capcut.com/login";

// ──────────────────────────────────────────────────────────────────
// Video upload limits. The final ad uploads straight to Supabase (bucket
// "girlsvideos") via a signed URL, so it's NOT bound by the ~4.5MB
// server-action body cap. The real ceiling is the Supabase project's
// global upload limit (50MB on the free plan) — this MUST stay at or under
// the bucket's file-size limit, or uploads fail AT Supabase after transfer.
// To raise it: upgrade Supabase, bump the global + bucket limit, then bump
// this constant to match.
// ──────────────────────────────────────────────────────────────────

export const MAX_VIDEO_BYTES = 50_000_000; // 50MB — matches the girlsvideos bucket limit
export const ALLOWED_VIDEO_EXT = new Set(["mp4", "mov", "webm", "m4v"]);

export const ARTIFACT_KEYFRAME = "ad-keyframe";
export const ARTIFACT_VIDEO = "ad-video";
export const ARTIFACT_POSTER = "ad-poster";

// ──────────────────────────────────────────────────────────────────
// Scene ↔ keyframe pairing. Scene i animates keyframes[i] → keyframes[i+1].
// ──────────────────────────────────────────────────────────────────

export type ScenePair = {
  scene: Scene;
  /** 1-based scene number for display. */
  sceneNo: number;
  startIndex: number; // 0-based keyframe index
  endIndex: number;
  startKeyframe: Keyframe;
  endKeyframe: Keyframe;
};

/** Pair each scene with its start + end keyframe. Returns [] if the
 *  storyboard is malformed (scenes !== keyframes-1). */
export function scenePairs(storyboard: AdStoryboard): ScenePair[] {
  const { keyframes, scenes } = storyboard;
  if (scenes.length !== keyframes.length - 1) return [];
  return scenes.map((scene, i) => ({
    scene,
    sceneNo: i + 1,
    startIndex: i,
    endIndex: i + 1,
    startKeyframe: keyframes[i],
    endKeyframe: keyframes[i + 1],
  }));
}

/** Have all keyframe pictures been uploaded? */
export function allKeyframesUploaded(
  storyboard: AdStoryboard,
  uploadedKeyframeIds: Set<string>
): boolean {
  if (storyboard.keyframes.length === 0) return false;
  return storyboard.keyframes.every((k) => uploadedKeyframeIds.has(k.id));
}

// ──────────────────────────────────────────────────────────────────
// buildMagnificMotionPrompt — the start+end-frame instruction for one scene.
// ──────────────────────────────────────────────────────────────────

export function buildMagnificMotionPrompt(
  scene: Scene,
  startLabel: string,
  endLabel: string
): string {
  const motion =
    scene.motion?.trim() || "gentle, premium movement between the two frames";
  return [
    `Start frame = ${startLabel}.`,
    `End frame = ${endLabel}.`,
    `Motion: ${motion}.`,
    `About 4 seconds. Keep the subject and colors exactly as in the two pictures — just move between them.`,
  ].join("\n");
}

// ──────────────────────────────────────────────────────────────────
// buildCapcutShotList — the human checklist she follows in CapCut.
// Not an AI prompt — a step-by-step she reads while assembling.
// ──────────────────────────────────────────────────────────────────

export function buildCapcutShotList(
  storyboard: AdStoryboard,
  idea: AdIdea,
  ctx: PromptContext
): string {
  const action = idea.action?.trim() || "Visit the site";
  const feeling = idea.feeling?.trim() || "your brand's feeling";
  const url = ctx.brand?.siteUrl?.trim() || ctx.brand?.siteUrlDraft?.trim() || "";
  const pairs = scenePairs(storyboard);

  const L: string[] = [];
  L.push("1. Import your clips in this order:");
  pairs.forEach((p) => {
    L.push(`     Scene ${p.sceneNo}  (Picture ${p.startIndex + 1} → Picture ${p.endIndex + 1})`);
  });
  L.push("");
  L.push("2. Put each caption over its clip:");
  pairs.forEach((p) => {
    const cap = p.scene.caption?.trim() || "(your line here)";
    L.push(`     Scene ${p.sceneNo}:  “${cap}”`);
  });
  L.push("");
  L.push(`3. Add background music that feels ${feeling}  (CapCut → Audio).`);
  L.push("");
  L.push("4. Last frame = your end card:");
  L.push(`     “${action}”${url ? `   ·   ${url}` : ""}`);
  L.push("");
  L.push("5. Trim the whole thing to about 15 seconds. Export 1080p, vertical (9:16).");

  return L.join("\n");
}
