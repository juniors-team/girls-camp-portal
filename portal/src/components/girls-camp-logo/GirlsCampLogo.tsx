/**
 * GirlsCampLogo — the chunky bubbly "Girls CAMP" wordmark from the
 * moodboard. Built in CSS with Fredoka (Google Font) — a rounded
 * candy-display face that matches the Y2K girls-pack vibe.
 *
 * A small pink bow sticker peeks off the bottom-left of "Girls" for
 * the moodboard's signature detail.
 *
 * Props:
 *   - color  text color (default: white — for use on pink backgrounds)
 *   - size   "sm" | "md" | "lg" — controls the wordmark scale
 *   - tight  when true, removes the side bow + halo for header use
 */

import "./girls-camp-logo.css";

type Props = {
  color?: string;
  size?: "sm" | "md" | "lg";
  tight?: boolean;
};

const SIZES = {
  sm: { girls: 28, camp: 36, bow: 26 },
  md: { girls: 44, camp: 60, bow: 38 },
  lg: { girls: 72, camp: 96, bow: 60 },
};

export function GirlsCampLogo({
  color = "white",
  size = "md",
  tight = false,
}: Props) {
  const s = SIZES[size];
  return (
    <span
      className={`gc-logo${tight ? " is-tight" : ""}`}
      style={{ color }}
      aria-label="Girls Camp"
    >
      <span className="gc-stack">
        <span className="gc-girls" style={{ fontSize: s.girls }}>
          Girls
        </span>
        <span className="gc-camp" style={{ fontSize: s.camp }}>
          CAMP
        </span>
        {!tight && (
          <img
            src="/figma/shape-bow-pink.png"
            alt=""
            aria-hidden
            className="gc-bow"
            style={{ width: s.bow, height: "auto" }}
          />
        )}
      </span>
    </span>
  );
}
