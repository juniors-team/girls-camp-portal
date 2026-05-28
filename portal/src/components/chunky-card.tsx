/**
 * ChunkyCard — the v2 visual building block.
 *
 * 2px charcoal border + offset solid shadow + saturated bg color per
 * section. Use everywhere instead of recreating inline styles.
 *
 * See content/DESIGN.md "v2 OVERRIDES" + mockup-v2.html.
 */

import type { ReactNode } from "react";

type Bg =
  | "cream"
  | "cream-deep"
  | "coral"
  | "pink-soft"
  | "sky"
  | "mint"
  | "yellow"
  | "white";

type Shadow = "soft" | "default" | "strong" | "none";

type Props = {
  children: ReactNode;
  bg?: Bg;
  shadow?: Shadow;
  radius?: "md" | "lg" | "xl" | "2xl";
  padded?: boolean;
  className?: string;
};

const BG_CLASSES: Record<Bg, string> = {
  cream: "bg-[var(--cream)] text-[var(--charcoal)]",
  "cream-deep": "bg-[var(--cream-deep)] text-[var(--charcoal)]",
  coral: "bg-[var(--coral)] text-white",
  "pink-soft": "bg-[var(--pink-soft)] text-[var(--charcoal)]",
  sky: "bg-[var(--sky)] text-[var(--charcoal)]",
  mint: "bg-[var(--mint)] text-[var(--charcoal)]",
  yellow: "bg-[var(--yellow)] text-[var(--charcoal)]",
  white: "bg-white text-[var(--charcoal)]",
};

const SHADOW_CLASSES: Record<Shadow, string> = {
  none: "",
  soft: "shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
  default: "shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
  strong: "shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
};

const RADIUS_CLASSES = {
  md: "rounded-2xl",
  lg: "rounded-3xl",
  xl: "rounded-[28px]",
  "2xl": "rounded-[32px]",
};

export function ChunkyCard({
  children,
  bg = "cream",
  shadow = "default",
  radius = "lg",
  padded = true,
  className = "",
}: Props) {
  return (
    <div
      className={[
        BG_CLASSES[bg],
        SHADOW_CLASSES[shadow],
        RADIUS_CLASSES[radius],
        "border border-[rgba(229,74,98,0.18)]",
        padded ? "p-6" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
