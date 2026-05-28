/**
 * StickerDeco — drops glossy 3D moodboard stickers around a page as
 * decoration. The shapes are PNGs exported from the Girls Camp Figma
 * moodboard (file 7RnBPyvYIM6MrGbN0qVSUr) and live in /public/figma.
 *
 * Pass a `variant` to swap the placement preset:
 *   "journey"   — corners + side bumps for the stage-grid page
 *   "dashboard" — scattered around the coral welcome hero
 *   "day"       — light dusting near the prompt builder
 *
 * Purely decorative — pointer-events: none, aria-hidden.
 */

import "./sticker-deco.css";

type Variant = "journey" | "dashboard" | "day";

type Sticker = {
  src: string;
  /** CSS position — top/left/right/bottom percentages or px */
  style: React.CSSProperties;
  /** Width in px; height auto */
  width: number;
  /** Optional class to layer (z, animation) */
  className?: string;
};

const JOURNEY: Sticker[] = [
  { src: "/figma/shape-bow-pink.png",        width: 140, style: { top: "-4%", left: "-3%" },        className: "sd-tilt-l sd-float" },
  { src: "/figma/shape-sunburst-yellow.png", width: 120, style: { top: "3%",  right: "1%" },        className: "sd-tilt-r sd-float-slow" },
  { src: "/figma/shape-hexagon-blue.png",    width: 108, style: { top: "36%", left: "-4%" },        className: "sd-tilt-l sd-float-slow" },
  { src: "/figma/shape-clover.png",          width: 132, style: { top: "60%", right: "-3%" },       className: "sd-tilt-r sd-bob" },
  { src: "/figma/shape-swoosh.png",          width: 96,  style: { bottom: "16%", left: "4%" },      className: "sd-tilt-l sd-float-slow" },
  { src: "/figma/shape-circle-red.png",      width: 76,  style: { bottom: "6%",  right: "5%" },     className: "sd-bob" },
];

const DASHBOARD: Sticker[] = [
  { src: "/figma/shape-bow-pink.png",        width: 170, style: { top: "6%",  left: "3%"  },        className: "sd-tilt-l sd-float" },
  { src: "/figma/shape-sunburst-yellow.png", width: 132, style: { top: "10%", right: "8%" },        className: "sd-tilt-r sd-float-slow" },
  { src: "/figma/shape-clover.png",          width: 148, style: { bottom: "10%", left: "6%" },      className: "sd-tilt-l sd-bob" },
  { src: "/figma/shape-pill-pink.png",       width: 110, style: { bottom: "18%", right: "4%" },     className: "sd-tilt-r sd-float" },
  { src: "/figma/shape-hexagon-blue.png",    width: 88,  style: { top: "46%", left: "1%"  },        className: "sd-float-slow" },
  { src: "/figma/shape-circle-red.png",      width: 68,  style: { top: "28%", right: "2%" },        className: "sd-float" },
];

const DAY: Sticker[] = [
  // Pushed well into the margins so they don't overlap form text. Half
  // off-canvas creates a "peeking from behind" sticker-pack feel.
  { src: "/figma/shape-sunburst-yellow.png", width: 108, style: { top: "-5%",   right: "-7%" },     className: "sd-tilt-r sd-float-slow" },
  { src: "/figma/shape-bow-pink.png",        width: 120, style: { bottom: "2%",  left: "-10%" },    className: "sd-tilt-l sd-float" },
  { src: "/figma/shape-clover.png",          width: 96,  style: { top: "42%",   right: "-10%" },    className: "sd-tilt-r sd-bob" },
  { src: "/figma/shape-hexagon-blue.png",    width: 78,  style: { top: "22%",   left: "-9%" },      className: "sd-tilt-l sd-float-slow" },
  { src: "/figma/shape-circle-red.png",      width: 64,  style: { bottom: "26%", right: "-8%" },    className: "sd-float" },
  { src: "/figma/shape-swoosh.png",          width: 86,  style: { top: "68%",   left: "-8%" },      className: "sd-tilt-l sd-float-slow" },
];

const PRESETS: Record<Variant, Sticker[]> = {
  journey: JOURNEY,
  dashboard: DASHBOARD,
  day: DAY,
};

export function StickerDeco({ variant }: { variant: Variant }) {
  const stickers = PRESETS[variant];
  return (
    <div className="sticker-deco" aria-hidden>
      {stickers.map((s, i) => (
        <img
          key={i}
          src={s.src}
          alt=""
          className={`sticker ${s.className ?? ""}`}
          style={{ ...s.style, width: s.width, height: "auto" }}
          loading="lazy"
        />
      ))}
    </div>
  );
}
