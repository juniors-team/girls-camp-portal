/**
 * GirlsCampLogo — the official "Girls CAMP" logo, rendered from the brand
 * PNG asset (/girls-camp-logo.png): pink wordmark with the ribbon bow on a
 * transparent background.
 *
 * Props:
 *   - size   "sm" | "md" | "lg" — controls the rendered height
 *   - color  kept for API compatibility (the SVG carries its own colors)
 *   - tight  kept for API compatibility (no separate bow to toggle anymore)
 */

import "./girls-camp-logo.css";

type Props = {
  color?: string;
  size?: "sm" | "md" | "lg";
  tight?: boolean;
};

const HEIGHTS = { sm: 36, md: 78, lg: 128 };

export function GirlsCampLogo({ size = "md" }: Props) {
  return (
    <img
      src="/girls-camp-logo.png"
      alt="Girls Camp"
      className="gc-logo-img"
      style={{ height: HEIGHTS[size], width: "auto" }}
    />
  );
}
