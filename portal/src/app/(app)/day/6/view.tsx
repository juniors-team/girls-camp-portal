"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import type { ColorPalette } from "@/lib/day-2-types";
import {
  saveFinalSiteUrlAction,
  submitDay6Action,
  editDay6Action,
  redoDay6Action,
} from "./actions";
import "./day5.css";
import "@/components/prompt-builder/prompt-builder.css";

// Tone A (Opener) — last day of credits; today is final polish, publish + lock.
const RAYDA_INTRO =
  "Day 6. Last set of credits. Today we do the final polish on Lovable, hit Publish, and lock your official link — the one you'll share on Demo Day.";

type Props = {
  brandName: string;
  description: string | null;
  targetAudience: string | null;
  brandStory: string | null;
  tone: string[];
  feelingWords: string[];
  colors: ColorPalette;
  vibeImageUrl: string | null;
  logo2DUrl: string | null;
  siteScreenshotUrl: string | null;
  siteUrl: string | null;
  siteUrlDraft: string | null;
  day4Done: boolean;
  isLocked: boolean;
};

export function Day5View({
  brandName,
  description,
  targetAudience,
  brandStory,
  tone,
  feelingWords,
  colors,
  vibeImageUrl,
  logo2DUrl,
  siteScreenshotUrl,
  siteUrl,
  siteUrlDraft,
  day4Done,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [finalUrl, setFinalUrl] = useState<string>(siteUrl ?? siteUrlDraft ?? "");

  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  // Skip the first run of the save effect — initial state already matches DB.
  const urlMounted = useRef(false);

  useEffect(() => {
    if (!urlMounted.current) { urlMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      saveFinalSiteUrlAction(finalUrl).then((r) => {
        if ("error" in r) setError(r.error);
      });
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalUrl]);

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay6Action();
      if ("error" in result) { setError(result.error); return; }
      setShowCelebration(true);
    });
  }

  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const result = await editDay6Action();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Unlock your official link? Your saved link will be cleared so you can re-lock it. All your earlier work stays."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay6Action();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }

  const liveUrl = (finalUrl || siteUrl || siteUrlDraft || "").trim();
  const submitReady = liveUrl.length > 0;

  return (
    <div className="d5-shell">
      {/* ───────────── BLOCK 1 · Your site is live ───────────── */}
      <section className="d5-block">
        <header className="d5-block-head">
          <span className="d5-block-n">1</span>
          <h2 className="d5-block-title">Your site is live</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            You did it — the whole brand, built and online. Here it is on one
            card. Take a good look before you lock it in.
          </p>

          <div className="d5-reel">
            <div className="d5-reel-top">
              {logo2DUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo2DUrl} alt="Your logo" className="d5-reel-logo" />
              )}
              <div className="d5-reel-id">
                <p className="d5-reel-eyebrow">Your brand</p>
                <p className="d5-reel-name">{brandName}</p>
              </div>
            </div>

            <dl className="d5-reel-facts">
              {description && (
                <div className="d5-fact">
                  <dt>What it is</dt>
                  <dd>{description}</dd>
                </div>
              )}
              {targetAudience && (
                <div className="d5-fact">
                  <dt>Who it&apos;s for</dt>
                  <dd>{targetAudience}</dd>
                </div>
              )}
              {brandStory && (
                <div className="d5-fact">
                  <dt>Why it exists</dt>
                  <dd>{brandStory}</dd>
                </div>
              )}
              {tone.length > 0 && (
                <div className="d5-fact">
                  <dt>Tone</dt>
                  <dd>{tone.join(" · ")}</dd>
                </div>
              )}
              {feelingWords.length > 0 && (
                <div className="d5-fact">
                  <dt>Feels</dt>
                  <dd>{feelingWords.join(" · ")}</dd>
                </div>
              )}
            </dl>

            <div className="d5-reel-bottom">
              <div className="d5-reel-colors">
                <p className="d5-reel-eyebrow">Colors</p>
                <div className="d5-swatches">
                  <span style={{ background: colors.main }} title={colors.main} />
                  <span style={{ background: colors.accent1 }} title={colors.accent1} />
                  <span style={{ background: colors.accent2 }} title={colors.accent2} />
                </div>
              </div>
              {vibeImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={vibeImageUrl} alt="Your vibe" className="d5-reel-vibe" />
              )}
            </div>

            {/* Live site — the star of the day (screenshot + URL). */}
            <div className="d5-reel-site">
              <p className="d5-reel-eyebrow">Your live site</p>
              {siteScreenshotUrl ? (
                <a
                  href={liveUrl || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d5-site-shot"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={siteScreenshotUrl} alt="Your website" />
                </a>
              ) : (
                <p className="d5-site-empty">
                  {day4Done
                    ? "No screenshot saved yet — add one on Day 5."
                    : "Finish Day 5 to put your site live — your screenshot shows up here."}
                </p>
              )}
              {liveUrl && (
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d5-site-url"
                >
                  {liveUrl} ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── BLOCK 2 · Final polish checklist ───────────── */}
      <section className="d5-block">
        <header className="d5-block-head">
          <span className="d5-block-n">2</span>
          <h2 className="d5-block-title">One last polish pass</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            Use today&apos;s credits on Lovable for the last fixes, then run
            through this. When it looks right, hit <strong>Publish</strong> in
            Lovable to get your final shareable link.
          </p>
          <ul className="d5-checklist">
            <li>Are your colors right — the ones you picked, not defaults?</li>
            <li>Is your logo there and clear?</li>
            <li>Read every line out loud — any typos or leftover placeholder text?</li>
            <li>Does it look good on a phone screen, not just a laptop?</li>
            <li>Did you press <strong>Publish</strong> on Lovable to make it live?</li>
          </ul>
        </div>
      </section>

      {/* ───────────── BLOCK 3 · Lock your live link ───────────── */}
      <section className="d5-block">
        <header className="d5-block-head">
          <span className="d5-block-n">3</span>
          <h2 className="d5-block-title">Lock your live link</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            This is the official link you&apos;ll share on Demo Day. It&apos;s
            filled in from your Lovable link so far — confirm it, or paste the
            fresh <strong>Publish</strong> link from Lovable.
          </p>
          <input
            className="d5-url-input"
            value={finalUrl}
            onChange={(e) => { setError(null); setFinalUrl(e.target.value); }}
            placeholder="https://your-project.lovable.app"
            inputMode="url"
            spellCheck={false}
            disabled={isLocked}
          />
          {!day4Done && (
            <p className="d5-soft-note">
              You haven&apos;t finished Day 5 yet — keep building there first. Come
              back to lock your link once you&apos;ve published on Lovable.
            </p>
          )}
        </div>
      </section>

      {/* ───────────── Submit ───────────── */}
      {!isLocked && (
        <div className="d5-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 6 →"}
          </button>
          {!submitReady && (
            <p className="d5-continue-hint">
              Lock your live link above to finish Day 6.
            </p>
          )}
        </div>
      )}

      {/* ───────────── Locked banner ───────────── */}
      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Stage 3 done — your site is live and locked. Tomorrow we start
            telling the world.
          </span>
          <div className="pb-locked-actions">
            <button
              type="button"
              className="pb-edit-btn"
              onClick={handleEdit}
              disabled={pendingEdit || pendingRedo}
            >
              {pendingEdit ? "Opening…" : "✎ Edit"}
            </button>
            <button
              type="button"
              className="pb-redo-btn"
              onClick={handleRedo}
              disabled={pendingEdit || pendingRedo}
            >
              {pendingRedo ? "Clearing…" : "↺ Unlock link"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="d5-error" role="alert">{error}</p>
      )}

      {showCelebration && (
        <Celebration
          title="Stage 3 — done."
          message="Stage 3 done — your site is live and locked. Tomorrow we start telling the world."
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
