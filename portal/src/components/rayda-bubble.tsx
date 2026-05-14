/**
 * RaydaBubble — Rayda's speech, rendered as character dialogue.
 *
 * Gradient circle avatar + tailed white speech bubble + RAYDA eyebrow +
 * message text. Replaces the inline-only RaydaAvatar pattern from v1.
 *
 * The avatar is left, bubble points to it with a tail. Always visible on
 * authenticated screens before page content.
 */

import type { ReactNode } from "react";

type Props = {
  message: ReactNode;
  size?: "md" | "lg";
  name?: string;
};

const AVATAR_SIZE = {
  md: "size-[52px] text-2xl",
  lg: "size-[64px] text-3xl",
};

export function RaydaBubble({ message, size = "md", name = "Rayda" }: Props) {
  return (
    <div className="flex items-start gap-3.5">
      <div
        aria-label="Rayda"
        className={[
          AVATAR_SIZE[size],
          "shrink-0 rounded-full",
          "bg-[radial-gradient(circle_at_30%_30%,var(--yellow),var(--pink-hot)_60%,var(--coral))]",
          "border-2 border-[var(--charcoal)]",
          "flex items-center justify-center",
          "font-display font-semibold text-[var(--charcoal)]",
        ].join(" ")}
      >
        R
      </div>

      <div className="relative flex-1 min-w-0">
        {/* charcoal tail (outer triangle) */}
        <span
          aria-hidden
          className="absolute left-[-10px] top-[18px] block size-0 border-y-[6px] border-y-transparent border-r-[12px] border-r-[var(--charcoal)]"
        />
        {/* white tail (inner triangle, offset by 1px to leave the 2px border showing) */}
        <span
          aria-hidden
          className="absolute left-[-7px] top-[19px] block size-0 border-y-[5px] border-y-transparent border-r-[10px] border-r-white"
        />

        <div className="rounded-2xl border-2 border-[var(--charcoal)] bg-white px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--coral)]">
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
