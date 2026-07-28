"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { BrandMemory } from "@/components/brand-memory/BrandMemory";
import { useRayda } from "@/components/rayda-context";
import { fileToJpegDataUrl } from "@/lib/photo";
import type { ColorPalette } from "@/lib/day-2-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import {
  DAY4_STEP_TITLES,
  REPLIT_URL,
  STITCH_URL,
  buildReplitContext,
  isValidSiteUrl,
  looksLikeReplit,
} from "@/lib/day-4-types";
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
  "Day 5. A design is a promise — today you keep it. We take your code live on Replit. By the end you'll have a real link anyone in the world can open.";

type Props = {
  brandName: string;
  vibeImageUrl: string | null;
  logo2DUrl: string | null;
  colors: ColorPalette;
  tone: string[];
  /** Her exported Google Stitch code, saved on Day 4. */
  stitchCode: string;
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
  stitchCode,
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

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedContext, setCopiedContext] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const [uploading, startUpload] = useTransition();
  const [savingUrl, startSaveUrl] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const replitContext = useMemo(
    () => buildReplitContext(ctx, brandName),
    [ctx, brandName]
  );
  const codeChars = stitchCode.trim().length;
  const hasCode = codeChars > 0;
  const urlValid = isValidSiteUrl(siteUrl);

  // ── Step flow ──
  const lastStep = DAY4_STEP_TITLES.length - 1;
  const [step, setStep] = useState<number>(isLocked ? lastStep : 0);
  function goNext() {
    setError(null);
    setStep((s) => Math.min(DAY4_STEP_TITLES.length - 1, s + 1));
  }
  function goBack() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  async function copyText(
    text: string,
    setFlag: (v: boolean) => void
  ) {
    setError(null);
    try {
      await navigator.clipboard.writeText(text);
      setFlag(true);
      window.setTimeout(() => setFlag(false), 3500);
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

  // ── Auto-save the live link (debounced) — onBlur alone loses it if the
  // page reloads while the input still has focus. ──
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
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setScreenshotUrl(result.url);
    });
  }

  function clearScreenshot() {
    startUpload(async () => {
      const result = await clearSiteScreenshotAction();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setScreenshotUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    });
  }

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay4Action(siteUrl);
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
      const result = await editDay4Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Start Day 5 over? Your live link and screenshot will be cleared. Your earlier work stays."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay4Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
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
          <p className="d4-recap-eyebrow">Building on Days 1–3</p>
          <p className="d4-recap-brand">{brandName}</p>
          {tone.length > 0 && (
            <p className="d4-recap-tone">
              <i>Tone:</i> {tone.join(", ")}
            </p>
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
            Step {step + 1} of {DAY4_STEP_TITLES.length}
          </p>
          <p className="d4-steps-title">{DAY4_STEP_TITLES[step]}</p>
        </div>
        <div className="d4-steps-nav">
          <span className="d4-steps-dots" aria-hidden>
            {DAY4_STEP_TITLES.map((_, i) => (
              <span key={i} className={`d4-dot${i <= step ? " is-on" : ""}`} />
            ))}
          </span>
          {step > 0 && (
            <button type="button" className="v3-soft-btn" onClick={goBack}>
              ← Back
            </button>
          )}
          {step < DAY4_STEP_TITLES.length - 1 && (
            <button type="button" className="v3-glossy" onClick={goNext}>
              Next →
            </button>
          )}
        </div>
      </div>

      {/* ── STEP 1 — grab your code ── */}
      {step === 0 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">1</span>
            <h2 className="d4-block-title">Grab your code</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Remember the code you exported from Google Stitch yesterday? You
              saved it here — so you don&apos;t have to find it again. Tap{" "}
              <strong>Copy my code</strong> and it&apos;s on your clipboard,
              ready for Replit.
            </p>
            {hasCode ? (
              <>
                <div className="d4-codecard">
                  <span className="d4-codecard-icon" aria-hidden>
                    📦
                  </span>
                  <div>
                    <p className="d4-codecard-title">Your Stitch code is saved</p>
                    <p className="d4-codecard-meta">
                      {codeChars.toLocaleString()} characters · from Day 4
                    </p>
                  </div>
                </div>
                <div className="d4-actions">
                  <button
                    type="button"
                    className="v3-glossy"
                    onClick={() => copyText(stitchCode, setCopiedCode)}
                  >
                    Copy my code
                  </button>
                  {copiedCode && (
                    <span className="d4-copied">✓ Copied. Keep it for Step 3.</span>
                  )}
                </div>
                <p className="d4-fineprint">
                  Want to re-export instead? Open{" "}
                  <a href={STITCH_URL} target="_blank" rel="noopener noreferrer">
                    Stitch
                  </a>{" "}
                  → <strong>Export → Select all → Code to clipboard</strong>.
                </p>
              </>
            ) : (
              <div className="d4-codecard is-empty">
                <span className="d4-codecard-icon" aria-hidden>
                  ⚠️
                </span>
                <div>
                  <p className="d4-codecard-title">No code saved yet</p>
                  <p className="d4-codecard-meta">
                    Go back to{" "}
                    <a href={STITCH_URL} target="_blank" rel="noopener noreferrer">
                      Stitch
                    </a>
                    , then <strong>Export → Select all → Code to clipboard</strong>{" "}
                    and bring it to Replit.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── STEP 2 — open Replit ── */}
      {step === 1 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">2</span>
            <h2 className="d4-block-title">Open Replit</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Replit is free and runs right in your browser — nothing to
              install. Open it, sign up, and say hi to your building partner.
            </p>
            <ol className="d4-numlist">
              <li>
                <strong>Open replit.com</strong> in a new tab.
              </li>
              <li>
                Choose <strong>Sign up with Google</strong>.
              </li>
              <li>
                You&apos;re now talking to <strong>Replit Agent</strong> — it
                builds whatever you describe.
              </li>
            </ol>
            <div className="d4-actions">
              <a
                className="v3-glossy d4-linkbtn"
                href={REPLIT_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Replit →
              </a>
            </div>
          </div>
        </section>
      )}

      {/* ── STEP 3 — paste + give context ── */}
      {step === 2 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">3</span>
            <h2 className="d4-block-title">Paste + give it context</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Before you paste your code, tell Replit Agent what you&apos;re
              building. We wrote it for you from your brand — copy this first,
              paste it in Replit, then paste your code right after.
            </p>
            <div className="d4-preview">
              <p className="d4-preview-eyebrow">Your brand context · paste this first</p>
              <pre className="d4-preview-body">{replitContext}</pre>
            </div>
            <div className="d4-actions">
              <button
                type="button"
                className="v3-glossy"
                onClick={() => copyText(replitContext, setCopiedContext)}
              >
                Copy context
              </button>
              {copiedContext && (
                <span className="d4-copied">✓ Copied. Paste it in Replit first.</span>
              )}
              {hasCode && (
                <button
                  type="button"
                  className="v3-soft-btn"
                  onClick={() => copyText(stitchCode, setCopiedCode)}
                >
                  {copiedCode ? "✓ Code copied" : "Copy my code again"}
                </button>
              )}
            </div>
            <p className="d4-fineprint">
              Order matters: <strong>context first, then your code</strong>. The
              more Replit knows, the better it builds. Then press{" "}
              <strong>Run</strong>.
            </p>
          </div>
        </section>
      )}

      {/* ── STEP 4 — while it builds: brand memory game ── */}
      {step === 3 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">4</span>
            <h2 className="d4-block-title">While it builds…</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Replit Agent is building your site right now — that takes a few
              minutes. <strong>Leave it working</strong> in its tab. While you
              wait, play with your brand: tap two cards, find the matching
              pairs. When your site&apos;s ready, hit <strong>Next</strong>.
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

      {/* ── STEP 5 — publish + capture ── */}
      {step === 4 && (
        <section className="d4-block">
          <header className="d4-block-head">
            <span className="d4-block-n">5</span>
            <h2 className="d4-block-title">Publish your live link</h2>
          </header>
          <div className="d4-block-body">
            <p className="d4-helper">
              Once it runs, hit <strong>Publish</strong> (or Deploy) in Replit.
              It gives you a <strong>real URL</strong> — not a screenshot, not a
              mockup. Anyone, anywhere, on any device can open it. Paste it here.
            </p>

            <label className="d4-field-label" htmlFor="d4-url">
              Your live link
            </label>
            <input
              id="d4-url"
              className="d4-url-input"
              type="url"
              inputMode="url"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              onBlur={saveUrl}
              placeholder="https://your-app.replit.app"
              spellCheck={false}
              disabled={isLocked}
              autoComplete="off"
            />
            <p className="d4-url-meta">
              {siteUrl.trim() === "" ? (
                "Paste the link Replit gave you."
              ) : urlValid ? (
                <>
                  ✓ Looks like a real link
                  {!looksLikeReplit(siteUrl) && " (double-check it's your Replit URL)"}
                  {savingUrl && " · Saving…"}
                </>
              ) : (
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
                  Open my live site ↗
                </a>
              </div>
            )}

            {/* Screenshot capture */}
            <div className="d4-shot">
              <p className="d4-substep-title">Add a screenshot of your live app</p>
              <p className="d4-helper">
                Snap or upload a picture of your app running — it goes on your
                founder dashboard. (Optional, but it looks great later.)
              </p>
              {screenshotUrl ? (
                <div className="d4-shot-preview">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={screenshotUrl} alt="Your live app" />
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
      {step === 4 && !isLocked && (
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
              Paste your live link above to finish.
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
            Day 5. Done. Your brand is live on the internet. Tomorrow you test it
            and make it better.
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
        <p className="d4-error" role="alert">
          {error}
        </p>
      )}

      {showCelebration && (
        <Celebration
          title="You're live!"
          message="Your brand is on the internet — a real link anyone can open. Tomorrow you test it on someone and make it even better."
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
