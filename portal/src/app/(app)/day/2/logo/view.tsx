"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogoConfigBuilder } from "@/components/logo-config/LogoConfigBuilder";
import { Celebration } from "@/components/celebration/Celebration";
import { fileToJpegDataUrl } from "@/lib/photo";
import { copyThenOpen } from "@/lib/clipboard";
import { useRayda } from "@/components/rayda-context";
import { type ColorPalette, type LogoConfig } from "@/lib/day-2-types";
import {
  clearLogo2DAction,
  editDay2Action,
  redoDay2Action,
  saveLogo2DAction,
  saveLogoConfigAction,
  submitDay2Action,
} from "./actions";
import "../day2.css";
import "./logo.css";
import "@/components/prompt-builder/prompt-builder.css";

type Props = {
  brandName: string;
  vibeImageUrl: string;
  colors: ColorPalette;
  tone: string[];
  feelings: string[];
  initialLogoConfig: LogoConfig;
  logo2DUrl: string | null;
  isLocked: boolean;
};

const GEMINI_URL = "https://gemini.google.com/app";

const RAYDA_INTRO =
  "Brand identity locked. Now the logo. We'll build a prompt, you make it in Gemini, then upload the one you love. (Tomorrow we turn it 3D.)";

/**
 * The flat 2D logo — the brand's actual usable logo. Clean, modern,
 * vector-style. This is what goes on her brand kit, business cards,
 * social posts, etc.
 */
function buildLogoPrompt({
  brandName,
  cfg,
  feelings,
  colors,
}: {
  brandName: string;
  cfg: LogoConfig;
  feelings: string[];
  colors: ColorPalette;
}): string {
  const hasText =
    (cfg.contentType === "initial" ||
      cfg.contentType === "word" ||
      cfg.contentType === "combo") &&
    Boolean(cfg.logoText);
  const imageLine = cfg.includesImage && cfg.imageDescription
    ? `A stylized icon: ${cfg.imageDescription}.`
    : cfg.contentType === "image"
    ? "An abstract iconic mark — no text."
    : "";
  const textLine = hasText
    ? `The logo reads: "${cfg.logoText}"${cfg.contentType === "initial" ? " (the single letter, large and styled)" : ""}.`
    : "";
  const contentTypeReadable: Record<string, string> = {
    initial: "single-letter monogram",
    word: "wordmark only (just the brand name as the logo)",
    image: "icon only (no text)",
    combo: "combination mark (icon + word together)",
  };

  return `Generate an image with these instructions:

SUBJECT
A logo design for a brand called "${brandName}".

LOGO STRUCTURE
- Format: ${contentTypeReadable[cfg.contentType] || cfg.contentType}
- Shape container: ${cfg.shape === "none" ? "no surrounding shape — let the logo stand alone" : cfg.shape}
${imageLine ? `- ${imageLine}\n` : ""}${textLine ? `- ${textLine}\n` : ""}- Typography style: ${cfg.fontStyle}

STYLE
Clean, modern, premium-cute — for a young founder's brand. Single iconic mark: high contrast, simple shapes, readable small. Flat vector — solid fills, NO gradients, shadows, photorealism, or clutter.

MOOD
The brand feels ${feelings.join(", ")}.

COLOR PALETTE
- Primary: ${colors.main}
- Accent: ${colors.accent1}
Use the primary color most prominently.

COMPOSITION
Square. Centered on a clean white/transparent background, ~20% padding. High contrast with the background.

DO NOT INCLUDE
No scenery, borders, frames, extra text, mockups, or photorealism — just the logo.

GOAL
A single iconic, flat, scalable logo that captures the brand's feeling and reads at any size. This is the real logo.`;
}

export function Day2LogoView({
  brandName,
  vibeImageUrl,
  colors,
  tone,
  feelings,
  initialLogoConfig,
  logo2DUrl: initial2D,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [cfg, setCfg] = useState<LogoConfig>(initialLogoConfig);
  const [logo2DUrl, setLogo2DUrl] = useState<string | null>(initial2D);

  const [savingCfg, startSaveCfg] = useTransition();
  const [savingLogo, startSaveLogo] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const logoPrompt = useMemo(
    () => buildLogoPrompt({ brandName, cfg, feelings, colors }),
    [brandName, cfg, feelings, colors]
  );

  // Auto-save the logo config whenever it changes (debounced via transition)
  useEffect(() => {
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSaveCfg(async () => {
        await saveLogoConfigAction(cfg);
      });
    }, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg]);

  function saveAndOpenGemini() {
    setError(null);
    copyThenOpen(logoPrompt, GEMINI_URL).then((ok) => {
      if (!ok) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3500);
    });
    startSaveCfg(async () => {
      await saveLogoConfigAction(cfg);
    });
  }

  async function handle2DUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    let dataUrl: string;
    try {
      dataUrl = await fileToJpegDataUrl(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read file.");
      return;
    }
    startSaveLogo(async () => {
      const result = await saveLogo2DAction(dataUrl);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setLogo2DUrl(result.url);
    });
  }

  function handle2DReplace() {
    const ok = window.confirm("Replace the 2D logo?");
    if (!ok) return;
    startSaveLogo(async () => {
      await clearLogo2DAction();
      setLogo2DUrl(null);
    });
  }

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay2Action();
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
      const result = await editDay2Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Start Day 2 over? This clears your vibe image, logo, and Day 2 uploads. Your brand name and Day 1 work stay. Can't be undone."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay2Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  // Required to finish Day 2: the 2D logo (from Gemini). The 3D work is now
  // its own day (Day 3).
  const submitReady = Boolean(logo2DUrl);

  return (
    <div className="d2-shell">
      {/* Recap row */}
      <section className="d2l-recap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={vibeImageUrl} alt="Your moodboard" className="d2l-recap-vibe" />
        <div className="d2l-recap-meta">
          <p className="d2l-recap-eyebrow">From Page A</p>
          <p className="d2l-recap-brand">{brandName}</p>
          <p className="d2l-recap-tone">
            <i>Tone:</i> {tone.join(", ")}
          </p>
          <div className="d2l-recap-swatches">
            <span style={{ background: colors.main }} title={colors.main} />
            <span style={{ background: colors.accent1 }} title={colors.accent1} />
            <span style={{ background: colors.accent2 }} title={colors.accent2} />
          </div>
        </div>
      </section>

      {/* LOGO CONFIG */}
      <section className="d2-block">
        <header className="d2-block-head">
          <span className="d2-block-n">1</span>
          <h2 className="d2-block-title">Build your logo prompt</h2>
        </header>
        <div className="d2-block-body">
          <LogoConfigBuilder value={cfg} onChange={setCfg} disabled={isLocked} />

          <div className="d2-preview">
            <p className="d2-preview-eyebrow">Logo prompt · live</p>
            <pre className="d2-preview-body">{logoPrompt}</pre>
          </div>

          <div className="d2-actions">
            <button
              type="button"
              className="v3-glossy"
              onClick={saveAndOpenGemini}
              disabled={savingCfg || isLocked}
            >
              {savingCfg ? "Saving…" : "Copy prompt & open Gemini →"}
            </button>
            {copied && (
              <span className="d2-copied">✓ Copied. Paste it in Gemini.</span>
            )}
          </div>
        </div>
      </section>

      {/* 2D LOGO UPLOAD */}
      <section className="d2-block">
        <header className="d2-block-head">
          <span className="d2-block-n">2</span>
          <h2 className="d2-block-title">Upload your logo</h2>
        </header>
        <div className="d2-block-body">
          <p className="d2-helper">
            When Gemini gives you a logo you love, download it and upload
            here. This is your brand&apos;s actual usable logo.
          </p>

          {logo2DUrl ? (
            <div className="d2-upload-done">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo2DUrl} alt="Your logo" className="d2-vibe-thumb" />
              <button
                type="button"
                className="v3-soft-btn"
                onClick={handle2DReplace}
                disabled={savingLogo || isLocked}
              >
                ↺ Replace
              </button>
            </div>
          ) : (
            <label className="d2-upload-cta">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handle2DUpload}
                hidden
                disabled={savingLogo || isLocked}
              />
              <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                {savingLogo ? "Uploading…" : "Upload 2D logo"}
              </span>
            </label>
          )}
        </div>
      </section>

      {/* SUBMIT — shown once the 2D logo is uploaded. */}
      {logo2DUrl && !isLocked && (
        <div className="d2-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 2 →"}
          </button>
          <p className="d2-continue-hint">
            Next up on Day 3: we turn this logo into a real 3D model.
          </p>
        </div>
      )}

      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Day 2. Done. Your brand has a face. Tomorrow we make it 3D.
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
        <p className="d2-error" role="alert" style={{ position: "relative", zIndex: 5 }}>
          {error}
        </p>
      )}

      {showCelebration && (
        <Celebration
          title="Day 2 done!"
          message="Your brand has a face. Logo locked in. Tomorrow we make it 3D."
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
