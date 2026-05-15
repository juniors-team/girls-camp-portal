"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  STAGE_NAMES,
  stageDayLabel,
  type StageStatus,
} from "@/lib/stages";

type CampPlacement = { n: number; top: string; left: string };

// Trailmap variant placements (from mountain-variants.jsx)
const PLACEMENTS: CampPlacement[] = [
  { n: 1, top: "78%", left: "12%" },
  { n: 2, top: "60%", left: "30%" },
  { n: 3, top: "70%", left: "55%" },
  { n: 4, top: "42%", left: "70%" },
  { n: 5, top: "26%", left: "48%" },
  { n: 6, top: "18%", left: "82%" },
];

function TrailMap() {
  return (
    <svg
      className="mountain-svg"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      {/* River across the top — sky-deep stroke */}
      <path
        d="M -2,38 Q 18,40 30,30 Q 48,16 68,28 Q 84,36 102,30"
        fill="none"
        stroke="#6FA3B8"
        strokeWidth="3"
        strokeOpacity="0.25"
        strokeLinecap="round"
      />
      {/* Trail through camps — coral-dark dashed */}
      <path
        d="M 12,78 Q 22,68 30,60 Q 44,68 55,70 Q 64,56 70,42 Q 58,30 48,26 Q 65,20 82,18"
        fill="none"
        stroke="#BC3D2C"
        strokeWidth="0.7"
        strokeDasharray="1.4 1.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Tree stickers — mint-deep triangles */}
      <polygon points="20,52 22,57 18,57" fill="#3C8E68" stroke="#2A2422" strokeWidth="0.3" />
      <polygon points="80,68 82,73 78,73" fill="#3C8E68" stroke="#2A2422" strokeWidth="0.3" />
      <polygon points="62,86 64,91 60,91" fill="#3C8E68" stroke="#2A2422" strokeWidth="0.3" />
      <polygon points="44,92 46,97 42,97" fill="#3C8E68" stroke="#2A2422" strokeWidth="0.3" />
      <polygon points="92,46 94,51 90,51" fill="#3C8E68" stroke="#2A2422" strokeWidth="0.3" />
      <polygon points="6,62 8,67 4,67" fill="#3C8E68" stroke="#2A2422" strokeWidth="0.3" />
    </svg>
  );
}

type Props = {
  states: Record<number, StageStatus>;
  currentStage: number;
};

/**
 * MountainView — trail-map layout of the 6 stages.
 * Locked camps trigger a shake + Rayda lock-pop. Active camps navigate
 * to /stage/[n] which forwards to the right day inside that stage.
 */
export function MountainView({ states, currentStage }: Props) {
  const router = useRouter();
  const [shake, setShake] = useState<number | null>(null);
  const [lockPop, setLockPop] = useState<{
    stage: number;
    prevName: string;
  } | null>(null);
  const popTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (popTimer.current) window.clearTimeout(popTimer.current);
    },
    []
  );

  function handleCampClick(stageNum: number, state: StageStatus) {
    if (state === "locked") {
      const prev = STAGE_NAMES[stageNum - 1] ?? "the previous stage";
      setShake(stageNum);
      setLockPop({ stage: stageNum, prevName: prev });
      if (popTimer.current) window.clearTimeout(popTimer.current);
      popTimer.current = window.setTimeout(() => {
        setShake(null);
        setLockPop(null);
      }, 2600);
      return;
    }
    router.push(`/stage/${stageNum}`);
  }

  return (
    <div className="mountain-hero variant-trailmap">
      <TrailMap />

      {/* Summit flag */}
      <div
        className="summit-flag"
        style={{ top: "8%", left: "84%" }}
        aria-hidden
      >
        <span className="pole">⚑</span>
        <span className="label">Launch day</span>
      </div>

      {PLACEMENTS.map((c) => {
        const state = states[c.n] ?? "locked";
        const isHere = c.n === currentStage;
        const name = STAGE_NAMES[c.n];
        const days = stageDayLabel(c.n);
        const isShaking = shake === c.n;

        return (
          <button
            key={c.n}
            type="button"
            className={`camp ${isShaking ? "shake" : ""}`}
            data-state={state}
            data-here={isHere ? "true" : undefined}
            onClick={() => handleCampClick(c.n, state)}
            style={{ top: c.top, left: c.left }}
            aria-label={`Stage ${c.n}: ${name}`}
          >
            <div className="pin">{state === "completed" ? "✓" : c.n}</div>
            <div className="name">{name}</div>
            <div className="days">{days}</div>
            <div className="mini-badge">
              {state === "completed"
                ? "Done"
                : state === "locked"
                ? "Locked"
                : "Now →"}
            </div>

            {lockPop && lockPop.stage === c.n && (
              <div className="lock-pop">
                <b>Rayda</b>
                That one&apos;s{" "}
                <i style={{ fontStyle: "italic", color: "var(--coral)" }}>locked</i>
                , founder. Finish {lockPop.prevName} first.
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
