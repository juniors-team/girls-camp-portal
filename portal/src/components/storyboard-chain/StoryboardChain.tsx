"use client";

/**
 * StoryboardChain — a clean film-strip storyboard (content/STAGE_4_PRD.md §2).
 *
 * Top: all frames in one small row (Frame 1 → 2 → 3), each a thumbnail (the
 * uploaded picture, or its number until made). Below: one compact row per
 * SCENE with caption + motion. Each scene runs Frame i → Frame i+1, so the
 * shared frame (e.g. Frame 2 = end of Scene 1 AND start of Scene 2) appears
 * once in the strip and is reused across the scene rows.
 *
 * Image prompts live in the "Make your pictures" section, not here — this is
 * just the visual timeline. Caption + motion are editable on Day 6; the whole
 * thing is read-only on Day 7.
 */

import { Fragment } from "react";
import {
  type AdStoryboard,
  type Scene,
  MAX_CAPTION_LEN,
  MAX_MOTION_LEN,
} from "@/lib/day-6-types";
import "./storyboard-chain.css";

type Props = {
  storyboard: AdStoryboard;
  disabled?: boolean;
  /** keyframeId → uploaded image url. Fills the thumbnails when present. */
  thumbs?: Record<string, string>;
  onChange?: (next: AdStoryboard) => void;
};

export function StoryboardChain({ storyboard, disabled, thumbs, onChange }: Props) {
  const { keyframes, scenes } = storyboard;

  function patchScene(i: number, patch: Partial<Scene>) {
    if (disabled || !onChange) return;
    onChange({
      keyframes,
      scenes: scenes.map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    });
  }

  if (scenes.length !== keyframes.length - 1 || keyframes.length < 2) return null;

  return (
    <div className="sbc">
      {/* ── Film strip: all frames in one row ── */}
      <div className="sbc-strip">
        {keyframes.map((kf, i) => {
          const thumb = thumbs?.[kf.id];
          return (
            <Fragment key={kf.id}>
              <div className="sbc-cell">
                <span className="sbc-cell-label">Frame {i + 1}</span>
                <div className="sbc-thumb">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt={`Frame ${i + 1}`} />
                  ) : (
                    <span className="sbc-thumb-num">{i + 1}</span>
                  )}
                </div>
              </div>
              {i < keyframes.length - 1 && (
                <span className="sbc-strip-arrow" aria-hidden>→</span>
              )}
            </Fragment>
          );
        })}
      </div>
      <p className="sbc-strip-note">
        Each frame flows into the next — that&apos;s what makes the ad one smooth shot.
      </p>

      {/* ── Scenes: caption + motion ── */}
      <div className="sbc-scenes">
        {scenes.map((scene, i) => (
          <div className="sbc-scene-row" key={scene.id}>
            <div className="sbc-scene-head">
              <span className="sbc-scene-tag">Scene {i + 1}</span>
              <span className="sbc-scene-route">Frame {i + 1} → Frame {i + 2}</span>
            </div>

            <div className="sbc-field">
              <span className="sbc-field-label">Caption on screen</span>
              {disabled ? (
                <p className="sbc-cap-ro">
                  {scene.caption.trim() ? `“${scene.caption}”` : "—"}
                </p>
              ) : (
                <input
                  className="sbc-cap-input"
                  value={scene.caption}
                  onChange={(e) =>
                    patchScene(i, { caption: e.target.value.slice(0, MAX_CAPTION_LEN) })
                  }
                  placeholder="The words on screen (8 words max)"
                  maxLength={MAX_CAPTION_LEN}
                  aria-label={`Scene ${i + 1} caption`}
                />
              )}
            </div>

            <div className="sbc-field">
              <span className="sbc-field-label">Motion — how it moves</span>
              {disabled ? (
                <p className="sbc-motion-ro">{scene.motion.trim() || "—"}</p>
              ) : (
                <input
                  className="sbc-motion-input"
                  value={scene.motion}
                  onChange={(e) =>
                    patchScene(i, { motion: e.target.value.slice(0, MAX_MOTION_LEN) })
                  }
                  placeholder="e.g. slow push-in from the bottle to her hands"
                  maxLength={MAX_MOTION_LEN}
                  aria-label={`Scene ${i + 1} motion`}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
