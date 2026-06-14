"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import type { LaunchQuote } from "@/lib/day-9-types";
import { submitDay9Action, editDay9Action } from "./actions";
import "./day9.css";

// Tone A (Opener) — the finale. From STAGE_GREETINGS[6].
const RAYDA_INTRO =
  "Launch Day, founder. You walk in. You walk out a brand.";

type Props = {
  brandName: string;
  quote: LaunchQuote;
  isLaunched: boolean;
};

export function Day9View({ brandName, quote, isLaunched }: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [launching, startLaunch] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  function handleLaunch() {
    setError(null);
    startLaunch(async () => {
      const result = await submitDay9Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setShowCelebration(true);
    });
  }

  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const result = await editDay9Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="d9-shell">
      {/* ───────────── Inspiration quote ───────────── */}
      <section className="d9-quote">
        <span className="d9-quote-mark" aria-hidden>
          &ldquo;
        </span>
        <p className="d9-quote-text">{quote.quote}</p>
        <p className="d9-quote-author">— {quote.author}</p>
      </section>

      {/* ───────────── Your pitch deck (brand kit) ───────────── */}
      <section className="d9-block">
        <header className="d9-block-head">
          <span className="d9-block-n">1</span>
          <h2 className="d9-block-title">Your pitch deck</h2>
        </header>
        <div className="d9-block-body">
          <p className="d9-helper">
            Everything you built lives in one place — your logo, your story, your
            colors, your ad, your pitch. This is what you show the world today.
            Open it, scroll it, present it.
          </p>
          <Link href="/brand" className="d9-kit-cta">
            Open my brand kit →
          </Link>
        </div>
      </section>

      {/* ───────────── Launch ───────────── */}
      {!isLaunched ? (
        <div className="d9-launch">
          <p className="d9-launch-line">
            Ready, <span className="d9-launch-brand">{brandName}</span>?
          </p>
          <button
            type="button"
            className="d9-launch-btn"
            onClick={handleLaunch}
            disabled={launching}
          >
            {launching ? "Launching…" : "🚀 Launch me"}
          </button>
          <p className="d9-launch-hint">
            This closes your founder journey. You earned it.
          </p>
        </div>
      ) : (
        <div className="d9-launched">
          <p className="d9-launched-badge">✓ Launched</p>
          <p className="d9-launched-line">
            You did it, founder. Six stages, one brand — all yours.
          </p>
          <div className="d9-launched-actions">
            <Link href="/brand" className="d9-kit-cta">
              Open my brand kit →
            </Link>
            <button
              type="button"
              className="d9-edit-btn"
              onClick={handleEdit}
              disabled={pendingEdit}
            >
              {pendingEdit ? "Opening…" : "↺ Re-open"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="d9-error" role="alert">
          {error}
        </p>
      )}

      {showCelebration && (
        <Celebration
          title="You're a founder."
          message="Khalas — you made it. Six stages, one founder. Now go show them what you built."
          ctaLabel="See your journey"
          ctaHref="/journey"
          onClose={() => {
            setShowCelebration(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
