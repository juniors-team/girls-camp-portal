"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CursorSparkles } from "@/components/cursor-sparkles/CursorSparkles";
import "./welcome.css";

type Props = {
  founderName: string;
  squadName: string;
  nextHref: string;
};

/**
 * Welcome — the "Ahlan, Layan / Camp starts NOW" celebration.
 * Full-bleed coral page with confetti, big serif name, pulsing CTA.
 */
export function WelcomeView({ founderName, squadName, nextHref }: Props) {
  const router = useRouter();
  const [out, setOut] = useState(false);

  function enter() {
    if (out) return;
    setOut(true);
    window.setTimeout(() => router.push(nextHref), 380);
  }

  return (
    <div className={`wel-shell ${out ? "is-out" : ""}`}>
      <CursorSparkles />
      {/* Confetti — scattered shapes (positions from handoff) */}
      <div className="wel-confetti" aria-hidden>
        <span className="c c-yellow" style={{ top: "8%", left: "12%" }} />
        <span className="c c-pink" style={{ top: "16%", left: "78%" }} />
        <span className="c c-mint" style={{ top: "30%", left: "6%" }} />
        <span className="c c-yellow" style={{ top: "62%", left: "88%" }} />
        <span className="c c-coral" style={{ top: "76%", left: "10%" }} />
        <span className="c c-pink" style={{ top: "88%", left: "60%" }} />
        <span className="c c-mint" style={{ top: "12%", left: "44%" }} />
        <span className="c c-coral" style={{ top: "50%", left: "20%" }} />
        <span className="c c-yellow" style={{ top: "46%", left: "72%" }} />

        {/* Squiggly cream lines */}
        <svg className="wel-squig sq1" viewBox="0 0 80 40" aria-hidden>
          <path
            d="M 4 20 Q 16 4 28 20 T 52 20 T 76 20"
            fill="none"
            stroke="#2A2422"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
        <svg className="wel-squig sq2" viewBox="0 0 60 30" aria-hidden>
          <path
            d="M 4 16 Q 14 4 24 16 T 44 16 T 56 16"
            fill="none"
            stroke="#2A2422"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        {/* Spinning stars */}
        <svg className="wel-star s1" viewBox="0 0 40 40" aria-hidden>
          <path
            d="M 20 4 L 24 16 L 36 18 L 26 26 L 30 38 L 20 30 L 10 38 L 14 26 L 4 18 L 16 16 Z"
            fill="#E85A47"
            stroke="#2A2422"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
        <svg className="wel-star s2" viewBox="0 0 30 30" aria-hidden>
          <path
            d="M 15 3 L 18 12 L 27 13 L 19 19 L 22 28 L 15 22 L 8 28 L 11 19 L 3 13 L 12 12 Z"
            fill="#FBD86A"
            stroke="#2A2422"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="wel-content">
        <p className="wel-eyebrow">
          Squad <i>{squadName}</i>
        </p>

        <h1 className="wel-greet">
          <span className="wel-ahlan">Ahlan,</span>
          <span className="wel-name">
            {founderName}
            <i>.</i>
          </span>
        </h1>

        <p className="wel-now">
          Camp starts <span className="wel-now-pop">NOW</span>
        </p>

        <button className="wel-cta" onClick={enter} aria-label="Begin">
          <span className="wel-cta-arrow" aria-hidden>
            →
          </span>
        </button>

        <p className="wel-tap">tap to begin</p>
      </div>
    </div>
  );
}
