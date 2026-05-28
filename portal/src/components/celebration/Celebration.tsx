"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import "./celebration.css";

type Props = {
  /** Big celebratory title. Defaults to "Day done!" */
  title?: string;
  /** Rayda message under the title. */
  message: string;
  /** Optional CTA link — defaults to "See your journey →" pointing to /journey. */
  ctaLabel?: string;
  ctaHref?: string;
  /** Called when she taps outside / hits Esc / clicks "Stay here". */
  onClose: () => void;
};

const CONFETTI_PIECES = 50;
const CONFETTI_COLORS = [
  "var(--coral)",
  "var(--yellow)",
  "var(--mint, #a6d9c0)",
  "var(--pink-hot, #ed5a8c)",
  "var(--sky, #a6ceed)",
  "#fff",
];
const SHAPES = ["square", "circle", "strip"] as const;

/**
 * Full-screen celebration overlay. Renders confetti raining from the
 * top while a centered card congratulates the founder. Used when she
 * completes a day. Reusable for Day 2 / 3 / etc. with different copy.
 *
 * Respects prefers-reduced-motion (motion off, popup still shows).
 */
export function Celebration({
  title = "Day done!",
  message,
  ctaLabel = "See your journey",
  ctaHref = "/journey",
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // Trap focus + close on Esc
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Pre-compute confetti piece styles once on mount. Each piece gets a
  // random horizontal start, color, shape, rotation, fall duration,
  // and animation delay so they don't all move in sync.
  const pieces = Array.from({ length: CONFETTI_PIECES }, (_, i) => {
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const shape = SHAPES[i % SHAPES.length];
    const left = Math.random() * 100;
    const delay = Math.random() * 0.6;
    const duration = 2 + Math.random() * 1.6;
    const drift = (Math.random() - 0.5) * 24; // -12..12 vw drift
    const rot = Math.random() * 360;
    return {
      key: i,
      color,
      shape,
      style: {
        left: `${left}%`,
        animationDuration: `${duration}s`,
        animationDelay: `${delay}s`,
        // Custom property used by the keyframes for the per-piece drift
        ["--drift" as string]: `${drift}vw`,
        ["--rot" as string]: `${rot}deg`,
        background: color,
      } as React.CSSProperties,
    };
  });

  return (
    <div
      className="celebrate-shell"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebrate-title"
      onClick={onClose}
    >
      {/* Confetti raining from the top */}
      <div className="celebrate-confetti" aria-hidden>
        {pieces.map((p) => (
          <span
            key={p.key}
            className={`confetti confetti-${p.shape}`}
            style={p.style}
          />
        ))}
      </div>

      {/* The popup itself — stops click propagation so tapping the card
          doesn't close the modal accidentally. */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="celebrate-card"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="celebrate-eyebrow">
          <span className="dot" aria-hidden /> Rayda
        </p>
        <h1 id="celebrate-title" className="celebrate-title">
          {title}
        </h1>
        <p className="celebrate-message">{message}</p>

        <div className="celebrate-actions">
          <Link href={ctaHref} className="celebrate-cta">
            {ctaLabel} →
          </Link>
          <button
            type="button"
            className="celebrate-stay"
            onClick={onClose}
          >
            Stay here
          </button>
        </div>
      </div>
    </div>
  );
}
