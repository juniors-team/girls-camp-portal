/**
 * RaydaBubble — Rayda's real character portrait + her speech bubble.
 *
 * The portrait lives at /rayda.png in the public folder (a static asset
 * Sarah uploads). CSS keyframes make the static image feel alive:
 *   - breathe   gentle scale loop
 *   - float     vertical drift
 *   - sway      small head-tilt rotation
 *   - talk-pulse (triggered via prop) — a soft pop on new message
 *
 * Server-renderable presentation component (no client state needed for
 * the looping animations — they're pure CSS).
 */

import type { ReactNode } from "react";
import "./rayda.css";

type Props = {
  message: ReactNode;
  size?: "md" | "lg";
  name?: string;
  /** When true, the portrait briefly pulses — fires on new dialogue. */
  talking?: boolean;
};

const AVATAR_PX = {
  md: 64,
  lg: 84,
};

export function RaydaBubble({
  message,
  size = "md",
  name = "Rayda",
  talking = false,
}: Props) {
  const px = AVATAR_PX[size];
  return (
    <div className="flex items-start gap-3.5">
      <div
        className={`rayda-portrait${talking ? " is-talking" : ""}`}
        style={{ width: px, height: px }}
        aria-label="Rayda"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/rayda.jpeg"
          alt=""
          className="rayda-img"
        />
      </div>

      <div className="relative flex-1 min-w-0">
        {/* charcoal tail (outer triangle) */}
        <span
          aria-hidden
          className="absolute left-[-10px] top-[18px] block size-0 border-y-[6px] border-y-transparent border-r-[12px] border-r-[var(--charcoal)]"
        />
        {/* white tail (inner triangle, offset by 1px to leave the border showing) */}
        <span
          aria-hidden
          className="absolute left-[-7px] top-[19px] block size-0 border-y-[5px] border-y-transparent border-r-[10px] border-r-white"
        />

        <div className="rounded-2xl border-2 border-[var(--charcoal)] bg-white px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--pink-cherry)]">
            {name}
          </p>
          <div className="mt-0.5 text-sm leading-relaxed text-[var(--charcoal)]">
            {message}
          </div>
        </div>
      </div>
    </div>
  );
}
