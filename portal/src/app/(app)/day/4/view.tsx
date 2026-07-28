"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import { WireframeBuilder } from "@/components/wireframe-builder/WireframeBuilder";
import {
  BRAND_KINDS,
  FIXED_PAGES,
  buildStitchPrompt,
  starterPages,
  thirdPageName,
  totalBlocks,
  type BrandKind,
  type SiteStructure,
  type WireframePage,
} from "@/lib/day-3-types";
import type { ColorPalette } from "@/lib/day-2-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import {
  editDay3Action,
  redoDay3Action,
  saveSiteStructureAction,
  saveStitchCodeAction,
  submitDay3Action,
} from "./actions";
import "./day3.css";
import "@/components/prompt-builder/prompt-builder.css";

const STITCH_URL = "https://stitch.withgoogle.com";

const RAYDA_INTRO =
  "Day 4. Every brand needs a home on the internet. Today you build yours — three pages, your brand, your words.";

type Props = {
  brandName: string;
  vibeImageUrl: string | null;
  logo2DUrl: string | null;
  colors: ColorPalette;
  tone: string[];
  initialSiteStructure: SiteStructure;
  initialStitchCode: string;
  /** Brand kind from Day 1's worldDump. Used to skip the picker if already known. */
  brandKindFromDay1: BrandKind | null;
  ctx: PromptContext;
  isLocked: boolean;
};

export function Day3View({
  brandName,
  vibeImageUrl,
  logo2DUrl,
  colors,
  tone,
  initialSiteStructure,
  initialStitchCode,
  brandKindFromDay1,
  ctx,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [brandKind, setBrandKind] = useState<BrandKind | null>(
    initialSiteStructure.brandKind
  );
  // Seed the 3 fixed camp pages when a brand kind is already known (from Day 1)
  // but nothing has been built yet — so she opens onto a real starting layout.
  const [pages, setPages] = useState<WireframePage[]>(() =>
    initialSiteStructure.pages.length === 0 && initialSiteStructure.brandKind
      ? starterPages(initialSiteStructure.brandKind)
      : initialSiteStructure.pages
  );
  const [stitchCode, setStitchCode] = useState<string>(initialStitchCode);

  // Show the brand-kind picker only if Day 1 didn't capture it
  const [showKindPicker, setShowKindPicker] = useState(
    brandKindFromDay1 === null && brandKind === null
  );

  const [savingStructure, startSaveStructure] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [error, setError] = useState<string | null>(null);
  const [stitchCopied, setStitchCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  // Skip the first effect run on mount — the initial state already matches
  // the server data and we don't want an immediate save on every page load.
  const hasMounted = useRef(false);

  // ── Auto-save structure on change ──
  useEffect(() => {
    if (!hasMounted.current) { hasMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSaveStructure(async () => {
        const payload: SiteStructure = { brandKind, pages };
        const result = await saveSiteStructureAction(payload);
        if ("error" in result) setError(result.error);
      });
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandKind, pages]);

  // ── Auto-save the pasted Stitch code (debounced) — onBlur alone loses
  // the paste if the page reloads while the textarea still has focus. ──
  const stitchMounted = useRef(false);
  useEffect(() => {
    if (!stitchMounted.current) { stitchMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      void saveStitchCodeAction(stitchCode);
    }, 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stitchCode]);

  // ── Confirm brand kind (from picker or from Day 1) ──
  function confirmBrandKind(k: BrandKind) {
    if (isLocked) return;
    const isFirst = brandKind === null && pages.length === 0;
    setBrandKind(k);
    setShowKindPicker(false);
    if (isFirst) setPages(starterPages(k));
  }

  // ── Stitch prompt (live) ──
  const stitchPrompt = useMemo(
    () => buildStitchPrompt(ctx, { brandKind, pages }),
    [ctx, brandKind, pages]
  );

  async function copyStitchAndOpen() {
    setError(null);
    try {
      await navigator.clipboard.writeText(stitchPrompt);
      setStitchCopied(true);
      window.setTimeout(() => setStitchCopied(false), 3500);
    } catch { /* fallthrough */ }
    window.open(STITCH_URL, "_blank", "noopener,noreferrer");
  }

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay3Action(stitchCode);
      if ("error" in result) { setError(result.error); return; }
      setShowCelebration(true);
    });
  }

  function saveStitchCode() {
    void saveStitchCodeAction(stitchCode);
  }

  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const result = await editDay3Action();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Start Day 4 over? Your wireframe will be cleared. Your brand name and all earlier work stays."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay3Action();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }

  const blockCount = totalBlocks(pages);
  const submitReady =
    Boolean(brandKind) && blockCount >= 3 && stitchCode.trim().length > 0;
  const currentKindMeta = BRAND_KINDS.find((k) => k.value === brandKind);
  const thirdTab = thirdPageName(brandKind);

  // ── Step flow (a "next page" inside Day 4) ──
  const [step, setStep] = useState<number>(isLocked ? 2 : 0);
  const stepTitles = [
    "Your site — 3 pages, one brand",
    "Build your layout",
    "Run it through Google Stitch",
  ];
  function goNext() {
    setError(null);
    if (step === 0) {
      if (!brandKind) {
        setShowKindPicker(true);
        setError("Pick what kind of brand it is first.");
        return;
      }
      setStep(1);
    } else if (step === 1) {
      setStep(2);
    }
  }
  function goBack() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  return (
    <div className="d3-shell">
      {/* ── Recap row ── */}
      <section className="d3-recap">
        {vibeImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={vibeImageUrl} alt="Your vibe" className="d3-recap-vibe" />
        )}
        <div className="d3-recap-meta">
          <p className="d3-recap-eyebrow">Building on Days 1 + 2</p>
          <p className="d3-recap-brand">{brandName}</p>
          {tone.length > 0 && (
            <p className="d3-recap-tone"><i>Tone:</i> {tone.join(", ")}</p>
          )}
          <div className="d3-recap-swatches">
            <span style={{ background: colors.main }} title={colors.main} />
            <span style={{ background: colors.accent1 }} title={colors.accent1} />
            <span style={{ background: colors.accent2 }} title={colors.accent2} />
          </div>
        </div>
        {logo2DUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo2DUrl} alt="Your logo" className="d3-recap-logo" />
        )}
      </section>

      {/* ── Step bar — Day 4 is a 3-step flow ── */}
      <div className="d3-steps">
        <div className="d3-steps-meta">
          <p className="d3-steps-eyebrow">Step {step + 1} of 3</p>
          <p className="d3-steps-title">{stepTitles[step]}</p>
        </div>
        <div className="d3-steps-nav">
          <span className="d3-steps-dots" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`d3-dot${i <= step ? " is-on" : ""}`} />
            ))}
          </span>
          {step > 0 && (
            <button type="button" className="v3-soft-btn" onClick={goBack}>
              ← Back
            </button>
          )}
          {step < 2 && (
            <button type="button" className="v3-glossy" onClick={goNext}>
              Next →
            </button>
          )}
        </div>
      </div>

      {/* ── STEP 1 — pages + brand kind ── */}
      {step === 0 && (
      <>
      <section className="d3-block">
        <header className="d3-block-head">
          <span className="d3-block-n">1</span>
          <h2 className="d3-block-title">Your site — 3 pages, one brand</h2>
        </header>
        <div className="d3-block-body">
          <p className="d3-helper">
            Every brand needs a home on the internet. Yours will be a{" "}
            <strong>landing page</strong> — think of it as your campaign page.
            It introduces your vision and mission to the world.
            <br /><br />
            Your site has <strong>three pages</strong>:
          </p>
          <div className="d3-pages-preview">
            {FIXED_PAGES.map((page, i) => {
              const isThird = page.id === "thirdPage";
              const name = isThird ? (thirdTab || "Your Offers") : page.name;
              const description = isThird
                ? (currentKindMeta?.thirdPageHelper ?? "Your offers — products, services, app, or events.")
                : page.description;
              return (
                <div key={page.id} className="d3-page-card">
                  <span className="d3-page-n">{i + 1}</span>
                  <span className="d3-page-emoji" aria-hidden>{page.emoji}</span>
                  <div>
                    <p className="d3-page-name">{name}</p>
                    <p className="d3-page-desc">{description}</p>
                  </div>
                </div>
              );
            })}
          </div>
          {brandKind && (
            <p className="d3-kind-confirmed">
              <span className="d3-kind-chip">
                {currentKindMeta?.emoji} {currentKindMeta?.label} brand
              </span>
              {" "}— from Day 1 · your third page is called{" "}
              <strong>&ldquo;{thirdTab}&rdquo;</strong>
              {!isLocked && (
                <button
                  type="button"
                  className="d3-kind-change-btn"
                  onClick={() => setShowKindPicker(true)}
                >
                  Change
                </button>
              )}
            </p>
          )}
        </div>
      </section>

      {/* ── Brand kind picker — only shown if Day 1 left it blank or Change clicked ── */}
      {(showKindPicker || !brandKind) && !isLocked && (
        <section className="d3-block">
          <header className="d3-block-head">
            <span className="d3-block-n">1b</span>
            <h2 className="d3-block-title">What kind of brand is it?</h2>
          </header>
          <div className="d3-block-body">
            <p className="d3-helper">
              {brandKindFromDay1
                ? "Day 1 had this — confirm or change it."
                : "You didn't pick this in Day 1 yet. Pick the closest one — it sets your third page."}
            </p>
            <div className="d3-card-grid">
              {BRAND_KINDS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`d3-card${brandKind === opt.value ? " is-picked" : ""}`}
                  onClick={() => confirmBrandKind(opt.value)}
                >
                  <span className="d3-card-emoji" aria-hidden>{opt.emoji}</span>
                  <span className="d3-card-label">{opt.label}</span>
                  <span className="d3-card-helper">{opt.helper}</span>
                  <span className="d3-card-third">→ &ldquo;{opt.thirdPageName}&rdquo; tab</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      </>
      )}

      {/* ── STEP 2 — builder ── */}
      {step === 1 && brandKind && (
        <section className="d3-block">
          <header className="d3-block-head">
            <span className="d3-block-n">2</span>
            <h2 className="d3-block-title">Build your layout</h2>
          </header>
          <div className="d3-block-body">
            <p className="d3-helper">
              Each tab up top is a <strong>page</strong> — switch between them,
              rename, reorder, or hit <strong>+ New page</strong> to add one (like
              Figma). Drag pieces from the palette onto the open page —{" "}
              <strong>full</strong> sections stack, <strong>small</strong> pieces
              take only their space and sit left / center / right. Drag the handle
              to reorder, ✕ to remove.
            </p>
            <WireframeBuilder
              pages={pages}
              brandKind={brandKind}
              brandColor={colors.main}
              disabled={isLocked}
              onChange={setPages}
            />
            <p className="d3-block-meta">
              {pages.length} page{pages.length === 1 ? "" : "s"} ·{" "}
              {blockCount} section{blockCount === 1 ? "" : "s"} placed
              {savingStructure && " · Saving…"}
              {blockCount < 3 && !isLocked && (
                <span className="d3-blocks-needed">
                  {" "}· need {3 - blockCount} more to submit
                </span>
              )}
            </p>
          </div>
        </section>
      )}

      {/* ── STEP 3 — Stitch prompt ── */}
      {step === 2 && brandKind && (
        <section className="d3-block">
          <header className="d3-block-head">
            <span className="d3-block-n">3</span>
            <h2 className="d3-block-title">Run it through Google Stitch</h2>
          </header>
          <div className="d3-block-body">
            <p className="d3-helper">
              This prompt tells Google Stitch exactly what to build — your
              brand, your 3 pages, your color palette. Copy it and paste it
              in Stitch. You&apos;ll get a first-pass design you can iterate on.
            </p>
            <div className="d3-preview">
              <p className="d3-preview-eyebrow">Stitch prompt · live</p>
              <pre className="d3-preview-body">{stitchPrompt}</pre>
            </div>
            <div className="d3-actions">
              <button
                type="button"
                className="v3-glossy"
                onClick={copyStitchAndOpen}
                disabled={isLocked}
              >
                Copy prompt &amp; open Stitch →
              </button>
              {stitchCopied && (
                <span className="d3-copied">✓ Copied. Paste it in Stitch.</span>
              )}
            </div>

            {/* Bring the exported code back to submit Day 4 */}
            <div className="d3-stitch-back">
              <p className="d3-substep-title">Then bring your code back ↓</p>
              <p className="d3-helper">
                Once your design looks good, in Stitch tap{" "}
                <strong>Export → Select all → Code to clipboard</strong>. Then
                paste it here — tomorrow we put it live on Replit.
              </p>
              <textarea
                className="d3-code-input"
                value={stitchCode}
                onChange={(e) => setStitchCode(e.target.value)}
                onBlur={saveStitchCode}
                placeholder="Paste your Google Stitch code here…"
                spellCheck={false}
                disabled={isLocked}
              />
              <p className="d3-code-meta">
                {stitchCode.trim()
                  ? `✓ ${stitchCode.trim().length.toLocaleString()} characters ready`
                  : "Paste your exported code to finish Day 4."}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── Submit (step 3) ── */}
      {step === 2 && !isLocked && (
        <div className="d3-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 4 →"}
          </button>
          {!submitReady && (
            <p className="d3-continue-hint">
              {!brandKind
                ? "Confirm your brand kind first."
                : blockCount < 3
                ? `Place at least ${3 - blockCount} more piece${3 - blockCount === 1 ? "" : "s"}.`
                : "Paste your Stitch code above to finish."}
            </p>
          )}
        </div>
      )}

      {/* ── Locked banner ── */}
      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Day 4. Done. The foundation is locked. Tomorrow you push it live.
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
        <p className="d3-error" role="alert">{error}</p>
      )}

      {showCelebration && (
        <Celebration
          title="Day 4 done!"
          message="The foundation is locked. Tomorrow you push it live on Replit."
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
