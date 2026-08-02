"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { BrandMemory } from "@/components/brand-memory/BrandMemory";
import { useRayda } from "@/components/rayda-context";
import { fileToJpegDataUrl } from "@/lib/photo";
import type { ColorPalette } from "@/lib/day-2-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import { isValidSiteUrl } from "@/lib/day-4-types";
import {
  LOVABLE_URL,
  LOVABLE_DAILY_CREDITS,
  lovableRefinements,
} from "@/lib/lovable";
import {
  clearSiteScreenshotAction,
  editDay4Action,
  redoDay4Action,
  saveSiteScreenshotAction,
  saveSiteUrlDraftAction,
  submitDay4Action,
} from "./actions";
import "./day4.css";
import "@/components/prompt-builder/prompt-builder.css";

const RAYDA_INTRO =
  "Day 5. Your credits are back — 5 fresh ones. Today isn't about starting over; it's about making yesterday's site better, one change at a time.";

const STEP_TITLES = [
  "Fresh credits",
  "Refine on Lovable",
  "While it builds…",
  "Save your progress",
] as const;

type Props = {
  brandName: string;
  vibeImageUrl: string | null;
  logo2DUrl: string | null;
  colors: ColorPalette;
  tone: string[];
  initialSiteUrl: string;
  initialScreenshotUrl: string | null;
  ctx: PromptContext;
  isLocked: boolean;
};

export function Day4View({
  brandName,
  vibeImageUrl,
  logo2DUrl,
  colors,
  tone,
  initialSiteUrl,
  initialScreenshotUrl,
  ctx,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [siteUrl, setSiteUrl] = useState<string>(initialSiteUrl);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(
    initialScreenshotUrl
  );

  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const [uploading, startUpload] = useTransition();
  const [savingUrl, startSaveUrl] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const refinements = useMemo(
    () => lovableRefinements(ctx, brandName),
    [ctx, brandName]
  );
  const urlValid = isValidSiteUrl(siteUrl);

  // ── Step flow ──
  const lastStep = STEP_TITLES.length - 1;
  const [step, setStep] = useState<number>(isLocked ? lastStep : 0);
  function goNext() {
    setError(null);
    setStep((s) => Math.min(lastStep, s + 1));
  }
  function goBack() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  async function copyText(text: string, idx: number) {
    setError(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx((v) => (v === idx ? null : v)), 3000);
    } catch {
      setError("Couldn't copy automatically — select the text and copy it.");
    }
  }

  function saveUrl() {
    if (isLocked) return;
    startSaveUrl(async () => {
      const result = await saveSiteUrlDraftAction(siteUrl);
      if ("error" in result) setError(result.error);
    });
  }

  // ── Auto-save the link (debounced) ──
  const urlMounted = useRef(false);
  useEffect(() => {
    if (!urlMounted.current) { urlMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSaveUrl(async () => {
        const result = await saveSiteUrlDraftAction(siteUrl);
        if ("error" in result) setError(result.error);
      });
    }, 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteUrl]);

  async function handleFile(file: File) {
    setError(null);
    let dataUrl: string;
    try {
      dataUrl = await fileToJpegDataUrl(file);
    } catch {
      setError("Couldn't read that image. Try a PNG or JPG.");
      return;
    }
    startUpload(async () => {
      const result = await saveSiteScreenshotAction(dataUrl);
      if ("error" in result) { setError(result.error); return; }
      setScreenshotUrl(result.url);
    });
  }

  function clearScreenshot() {
    startUpload(async () => {
      const result = await clearSiteScreenshotAction();
      if ("error" in result) { setError(result.error); return; }
      setScreenshotUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    });
  }

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay4Action(siteUrl);
      if ("error" in result) { setError(result.error); return; }
      setShowCelebration(true);
    });
  }

  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const result = await editDay4Action();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Start Day 5 over? Your saved link and screenshot will be cleared. Your Lovable site and earlier work stay."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay4Action();
      if ("error" in result) { setError(result.error); return; }
      setSiteUrl("");
      setScreenshotUrl(null);
      router.refresh();
    });
  }

  return (
    <div className="d4-shell">
      {/* ── Recap row ── */}
      <section className="d4-recap">
        {vibeImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={vibeImageUrl} alt="Your vibe" className="d4-recap-vibe" />
        )}
        <div className="d4-recap-meta">
          <p className="d4-recap-eyebrow">Building on Days 1–4</p>
          <p className="d4-recap-brand">{brandName}</p>
          {tone.length > 0 && (
            <p className="d4-recap-tone"><i>Tone:</i> {tone.join(", ")}</p>
          )}
          <div className="d4-recap-swatches">
            <span style={{ background: colors.main }} title={colors.main} />
            <span style={{ background: colors.accent1 }} title={colors.accent1} />
            <span style={{ background: colors.accent2 }} title={colors.accent2} />
          </div>
        </div>
        {logo2DUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo2DUrl} alt="Your logo" className="d4-recap-logo" />
        )}
      </section>

      {/* ── Step bar ── */}
      <div className="d4-steps">
        <div className="d4-steps-meta">
          <p className="d4-steps-eyebrow">
            Step {step + 1} of {STEP_TITLES.length}
          </p>
          <p className="d4-steps-title">{STEP_TITLES[step]}</p>
        </div>
        <div className="d4-steps-nav">
          <span className="d4-steps-dots" aria-hidden>
            {STEP_TITLES.map((_, i) => (
              <span key={i} className={`d4-dot${i <= step ? " is-on" : ""}`} />
            ))}
          </span>
          {step > 0 && (
            <button type="button" className="v3-soft-btn" onClick={goBack}>
              ← Back
            </button>
          )}
          {step < lastStep && (
            <button type="button" className="v3-glossy" onClick={goNext}>
              Next →
            </button>
          )}
        </div>
      </div>

      {/* ── STEP 1 — fresh credits ── */}
      {step === 0 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">1</span>
            <h2 className="d4-block-title">Your credits are back</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Overnight, Lovable gave you <strong>{LOVABLE_DAILY_CREDITS} fresh
              credits</strong>. Each message you send uses one — so today the game
              is: look carefully, then ask for the changes that matter most.
            </p>
            <ol className="d4-numlist">
              <li>Open your Lovable project from yesterday.</li>
              <li>Read every page slowly — what feels off?</li>
              <li>Pick your top few fixes. Don&apos;t spend a credit on a maybe.</li>
            </ol>
            <div className="d4-actions">
              <a
                className="v3-glossy d4-linkbtn"
                href={LOVABLE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Lovable →
              </a>
            </div>
          </div>
        </section>
      )}

      {/* ── STEP 2 — refine ── */}
      {step === 1 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">2</span>
            <h2 className="d4-block-title">Ask for one change at a time</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Here are strong changes to ask Lovable for — each one costs a credit,
              so copy the ones you need and skip the rest. Paste one, see the
              result, then decide the next.
            </p>
            <div className="d5-ref-list">
              {refinements.map((r, i) => (
                <div key={i} className="d5-ref-card">
                  <div className="d5-ref-top">
                    <p className="d5-ref-title">{r.title}</p>
                    <button
                      type="button"
                      className="v3-soft-btn"
                      onClick={() => copyText(r.prompt, i)}
                    >
                      {copiedIdx === i ? "✓ Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="d5-ref-prompt">{r.prompt}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── STEP 3 — while it builds ── */}
      {step === 2 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">3</span>
            <h2 className="d4-block-title">While it builds…</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Lovable takes a moment after each change. Leave it working. While you
              wait, play with your brand — tap two cards, find the matching pairs.
            </p>
            <BrandMemory
              brandName={brandName}
              logoUrl={logo2DUrl}
              vibeUrl={vibeImageUrl}
              colors={colors}
              words={[...tone, ...(ctx.brand?.feelingWords ?? [])]}
            />
          </div>
        </section>
      )}

      {/* ── STEP 4 — save progress ── */}
      {step === 3 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">4</span>
            <h2 className="d4-block-title">Save today&apos;s progress</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Paste your Lovable link so you can jump straight back tomorrow — in
              Lovable, copy the link from the preview (or Publish) at the top.
              Tomorrow you get 5 more credits for the final polish.
            </p>

            <label className="d4-field-label" htmlFor="d4-url">
              Your Lovable link
            </label>
            <input
              id="d4-url"
              className="d4-url-input"
              type="url"
              inputMode="url"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              onBlur={saveUrl}
              placeholder="https://your-project.lovable.app"
              spellCheck={false}
              disabled={isLocked}
              autoComplete="off"
            />
            <p className="d4-url-meta">
              {siteUrl.trim() === ""
                ? "Paste your Lovable link."
                : urlValid
                ? <>✓ Looks like a real link{savingUrl && " · Saving…"}</>
                : (
                  <span className="d4-url-bad">
                    That doesn&apos;t look like a link yet — it should start with
                    https://
                  </span>
                )}
            </p>

            {urlValid && (
              <div className="d4-actions">
                <a
                  className="v3-soft-btn d4-linkbtn"
                  href={siteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open my site ↗
                </a>
              </div>
            )}

            {/* Screenshot capture */}
            <div className="d4-shot">
              <p className="d4-substep-title">Add a screenshot of your site</p>
              <p className="d4-helper">
                Snap or upload a picture of your site so far — it goes on your
                founder dashboard. (Optional.)
              </p>
              {screenshotUrl ? (
                <div className="d4-shot-preview">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={screenshotUrl} alt="Your site" />
                  {!isLocked && (
                    <button
                      type="button"
                      className="v3-soft-btn"
                      onClick={clearScreenshot}
                      disabled={uploading}
                    >
                      {uploading ? "Working…" : "Replace"}
                    </button>
                  )}
                </div>
              ) : (
                <div className="d4-shot-drop">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    disabled={isLocked || uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFile(f);
                    }}
                  />
                  {uploading && <span className="d4-shot-uploading">Uploading…</span>}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── Submit (last step) ── */}
      {step === lastStep && !isLocked && (
        <div className="d4-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!urlValid || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 5 →"}
          </button>
          {!urlValid && (
            <p className="d4-continue-hint">
              Paste your Lovable link above to finish.
            </p>
          )}
        </div>
      )}

      {/* ── Locked banner ── */}
      {isLocked && (
        <div
          className="pb-locked-banner"
          style={{ position: "relative", zIndex: 5 }}
        >
          <span>
            Day 5. Done. Your site got better today. Tomorrow: 5 more credits, then
            you publish it for real.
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
              {pendingRedo ? "Clearing…" : "↺ Start over"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="d4-error" role="alert">{error}</p>
      )}

      {showCelebration && (
        <Celebration
          title="Even better!"
          message="Your site got sharper today. Tomorrow you get 5 more credits for the final polish — then you publish it for the world."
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
