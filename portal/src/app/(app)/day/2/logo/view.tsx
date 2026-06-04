"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogoConfigBuilder } from "@/components/logo-config/LogoConfigBuilder";
import { Celebration } from "@/components/celebration/Celebration";
import { fileToJpegDataUrl } from "@/lib/photo";
import { useRayda } from "@/components/rayda-context";
import {
  EXTRA_PRINT_MAX_LEN,
  type ColorPalette,
  type LogoConfig,
} from "@/lib/day-2-types";
import {
  clearExtraPrint3DAction,
  clearExtraPrint3DRenderAction,
  clearLogo2DAction,
  clearLogo3DAction,
  clearLogo3DRenderAction,
  editDay2Action,
  redoDay2Action,
  saveExtraPrint3DAction,
  saveExtraPrint3DRenderAction,
  saveExtraPrintAction,
  saveLogo2DAction,
  saveLogo3DAction,
  saveLogo3DRenderAction,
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
  logo3DRenderUrl: string | null;
  logo3DUrl: string | null;
  initialExtraPrintDescription: string;
  initialExtraPrint3DRenderUrl: string | null;
  initialExtraPrint3DUrl: string | null;
  isLocked: boolean;
};

const GEMINI_URL = "https://gemini.google.com/app";
const MESHY_URL = "https://www.meshy.ai/discover";

const RAYDA_INTRO =
  "Brand identity locked. Now the logo. We'll build a prompt, you make it in Gemini, then turn it 3D in Meshy.";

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
Clean, modern, premium-cute. Suitable for the brand of an 8–13 year old founder. Single iconic mark — high contrast, simple shapes, recognizable at small sizes. Flat vector style — crisp shapes, solid color fills, NO gradients, NO drop shadows, NO photorealism, NO clutter.

MOOD
The brand feels ${feelings.join(", ")}.

COLOR PALETTE
- Primary: ${colors.main}
- Accent: ${colors.accent1}
Use the primary color most prominently.

COMPOSITION
Square format. Logo centered on a clean white or transparent background with generous padding (roughly 20% breathing room on all sides). High contrast between logo and background.

DO NOT INCLUDE
No background scenery. No decorative borders or frames. No extra text beyond the logo itself. No mockups (don't show the logo on a shirt or a sign — just the logo). No photorealistic rendering.

GOAL
Produce a single iconic, scalable, FLAT logo mark that captures the brand's feeling and reads clearly at any size. This is the brand's actual logo — it'll live on her brand kit, social posts, business cards.`;
}

/**
 * A second prompt the girl runs AFTER she's locked in her 2D logo.
 * Tells Gemini "take the logo I'm uploading and re-render it as a
 * sculpted 3D object" — the output image then goes into Meshy's
 * image-to-3D pipeline.
 *
 * Note: when she pastes this in Gemini she ALSO uploads her 2D logo
 * file. The prompt explicitly references that uploaded image.
 */
function build3DRenderPrompt({
  brandName,
  cfg,
  feelings,
}: {
  brandName: string;
  cfg: LogoConfig;
  feelings: string[];
  colors: ColorPalette;
}): string {
  void cfg;
  return `Generate an image with these instructions:

SUBJECT
Take the logo image I'm uploading (the 2D logo for a brand called "${brandName}") and re-render it as a SIMPLE, SOLID 3D object made entirely of plain white material — designed to be easily 3D-printable. Same overall silhouette and recognizable shapes as my uploaded logo, but simplified into a chunky, sculptable form.

MATERIAL — PURE WHITE ONLY
- Entirely plain matte white, like an unpainted 3D-printed model or white plaster sculpture
- NO colors, NO gradients, NO patterns, NO surface decoration of any kind
- Smooth, slightly soft surface finish — like sanded PLA or clean ceramic
- Single uniform material across the whole object

FORM — DESIGNED FOR EASY 3D PRINTING
- Simple, chunky, low-detail geometry — think a child-friendly toy or a desk paperweight
- Thick, rounded edges everywhere — no sharp corners, no knife-edge details
- No thin pieces, no spindly arms, no fragile overhangs (anything thin would snap when printed)
- No floating or disconnected parts — everything fused into one continuous solid mass
- Flat or gently rounded bottom so it sits stable on a table
- Simplify any fine details from the 2D logo into bigger chunky shapes — keep the silhouette, lose the tiny details
- If the logo has text or letters, render them as chunky raised 3D letters fused to the body, thick enough to print

MOOD
The brand feels ${feelings.join(", ")}. Let that vibe come through in the proportions and gesture of the form — but keep the geometry simple.

COMPOSITION — CRITICAL FOR MESHY CONVERSION
- Square format
- Single subject, perfectly centered, photographed FRONT-ON (not isometric, not three-quarter, not from above)
- Pure white or very light neutral grey background — solid, no texture, no gradient
- Generous padding around the object (roughly 25% breathing room on all sides)
- Soft, even studio lighting from the front so the white form reads clearly — gentle shading on curves, no harsh shadows, no rim lights, no dramatic spotlights
- The object should be the ONLY thing in the frame

DO NOT INCLUDE
No colors of any kind (the object must be pure white). No painted details, no decals, no text patterns on the surface. No background scenery, no environment, no surface or ground beneath the object (a tight contact shadow directly under the object is fine). No mockups, no props, no decorative elements. No multiple instances. No bokeh, no lens flares, no watermarks. No thin/fragile geometry.

GOAL
Output a clean, simple, all-white 3D form that reads as a printable sculpture of my uploaded logo — easy for Meshy.ai to convert into a 3D model and easy for a 3D printer to make in one piece. Simple solid geometry, pure white material, even front-on lighting, neutral background — those four things matter more than anything else.`;
}

/**
 * The "extra print" 3D-render prompt — same pure-white printable form rules
 * as the logo 3D-render, but the subject is whatever the girl described
 * (a charm, a set of stars, a tiny figurine, etc.).
 */
function buildExtraPrint3DRenderPrompt({
  brandName,
  description,
  feelings,
}: {
  brandName: string;
  description: string;
  feelings: string[];
}): string {
  const desc = description.trim() || "a small brand-themed object";
  const moodLine =
    feelings.length > 0
      ? `The brand "${brandName}" feels ${feelings.join(", ")}. Let that mood come through in the proportions and gesture of the form — but keep the geometry simple.`
      : `The piece is for a brand called "${brandName}".`;
  return `Generate an image with these instructions:

SUBJECT
A simple, solid 3D object representing: ${desc}.
This is an extra brand-themed piece for the brand "${brandName}" — designed to be 3D-printed at the camp. Render it as if it were a small, single, sculpted object you could hold in your hand.

MATERIAL — PURE WHITE ONLY
- Entirely plain matte white, like an unpainted 3D-printed model or white plaster sculpture
- NO colors, NO gradients, NO patterns, NO surface decoration of any kind
- Smooth, slightly soft surface finish — like sanded PLA or clean ceramic
- Single uniform material across the whole object

FORM — DESIGNED FOR EASY 3D PRINTING
- Simple, chunky, low-detail geometry — think a child-friendly toy or a desk paperweight
- Thick, rounded edges everywhere — no sharp corners, no knife-edge details
- No thin pieces, no spindly arms, no fragile overhangs (anything thin would snap when printed)
- No floating or disconnected parts — if the description mentions multiple things (like "three stars"), FUSE them into one continuous solid shape on a small connected base
- Flat or gently rounded bottom so it sits stable on a table
- If the description has fine detail, simplify it into bigger chunky shapes — keep the silhouette readable, lose the tiny details
- If text or letters are part of the description, render them as chunky raised 3D letters fused to the body, thick enough to print

MOOD
${moodLine}

COMPOSITION — CRITICAL FOR MESHY CONVERSION
- Square format
- Single subject, perfectly centered, photographed FRONT-ON (not isometric, not three-quarter, not from above)
- Pure white or very light neutral grey background — solid, no texture, no gradient
- Generous padding around the object (roughly 25% breathing room on all sides)
- Soft, even studio lighting from the front so the white form reads clearly — gentle shading on curves, no harsh shadows, no rim lights, no dramatic spotlights
- The object should be the ONLY thing in the frame

DO NOT INCLUDE
No colors of any kind (the object must be pure white). No painted details, no decals, no surface patterns. No background scenery, no environment, no surface or ground beneath the object (a tight contact shadow directly under the object is fine). No mockups, no props, no decorative elements. No multiple separate instances (fuse multiples into one piece). No bokeh, no lens flares, no watermarks. No thin/fragile geometry.

GOAL
Output a clean, simple, all-white 3D form of ${desc} — easy for Meshy.ai to convert into a 3D model and easy for a 3D printer to make in one piece. Simple solid geometry, pure white material, even front-on lighting, neutral background — those four things matter more than anything else.`;
}

export function Day2LogoView({
  brandName,
  vibeImageUrl,
  colors,
  tone,
  feelings,
  initialLogoConfig,
  logo2DUrl: initial2D,
  logo3DRenderUrl: initial3DRender,
  logo3DUrl: initial3D,
  initialExtraPrintDescription,
  initialExtraPrint3DRenderUrl,
  initialExtraPrint3DUrl,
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
  const [logo3DRenderUrl, setLogo3DRenderUrl] = useState<string | null>(
    initial3DRender
  );
  const [logo3DUrl, setLogo3DUrl] = useState<string | null>(initial3D);
  const [extraPrintDesc, setExtraPrintDesc] = useState<string>(
    initialExtraPrintDescription
  );
  const [extraPrint3DRenderUrl, setExtraPrint3DRenderUrl] = useState<
    string | null
  >(initialExtraPrint3DRenderUrl);
  const [extraPrint3DUrl, setExtraPrint3DUrl] = useState<string | null>(
    initialExtraPrint3DUrl
  );

  const [savingCfg, startSaveCfg] = useTransition();
  const [savingLogo, startSaveLogo] = useTransition();
  const [savingRender, startSaveRender] = useTransition();
  const [saving3D, startSave3D] = useTransition();
  const [savingExtraDesc, startSaveExtraDesc] = useTransition();
  const [savingExtraRender, startSaveExtraRender] = useTransition();
  const [savingExtra3D, startSaveExtra3D] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [renderCopied, setRenderCopied] = useState(false);
  const [extraPromptCopied, setExtraPromptCopied] = useState(false);
  const [extraDescSaved, setExtraDescSaved] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const logoPrompt = useMemo(
    () => buildLogoPrompt({ brandName, cfg, feelings, colors }),
    [brandName, cfg, feelings, colors]
  );
  const renderPrompt = useMemo(
    () => build3DRenderPrompt({ brandName, cfg, feelings, colors }),
    [brandName, cfg, feelings, colors]
  );
  const extraPrompt = useMemo(
    () =>
      buildExtraPrint3DRenderPrompt({
        brandName,
        description: extraPrintDesc,
        feelings,
      }),
    [brandName, extraPrintDesc, feelings]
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

  async function saveAndOpenGemini() {
    setError(null);
    startSaveCfg(async () => {
      const result = await saveLogoConfigAction(cfg);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      try {
        await navigator.clipboard.writeText(logoPrompt);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 3500);
      } catch {
        /* fallthrough */
      }
      window.open(GEMINI_URL, "_blank", "noopener,noreferrer");
    });
  }

  async function copyRenderAndOpenGemini() {
    setError(null);
    try {
      await navigator.clipboard.writeText(renderPrompt);
      setRenderCopied(true);
      window.setTimeout(() => setRenderCopied(false), 3500);
    } catch {
      /* fallthrough */
    }
    window.open(GEMINI_URL, "_blank", "noopener,noreferrer");
  }

  async function handle3DRenderUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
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
    startSaveRender(async () => {
      const result = await saveLogo3DRenderAction(dataUrl);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setLogo3DRenderUrl(result.url);
    });
  }

  function handle3DRenderReplace() {
    const ok = window.confirm("Replace the 3D-render image?");
    if (!ok) return;
    startSaveRender(async () => {
      await clearLogo3DRenderAction();
      setLogo3DRenderUrl(null);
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

  async function handle3DUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    startSave3D(async () => {
      const result = await saveLogo3DAction(fd);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setLogo3DUrl(result.url);
    });
  }

  function handle3DReplace() {
    const ok = window.confirm("Replace the 3D logo?");
    if (!ok) return;
    startSave3D(async () => {
      await clearLogo3DAction();
      setLogo3DUrl(null);
    });
  }

  function saveExtraDesc() {
    if (isLocked) return;
    const trimmed = extraPrintDesc.trim();
    if (trimmed.length < 2) return;
    setError(null);
    startSaveExtraDesc(async () => {
      const result = await saveExtraPrintAction(trimmed);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setExtraDescSaved(true);
      window.setTimeout(() => setExtraDescSaved(false), 2500);
    });
  }

  async function copyExtraPromptAndOpenGemini() {
    setError(null);
    const trimmed = extraPrintDesc.trim();
    if (trimmed.length < 2) {
      setError("Describe what you want printed first.");
      return;
    }
    // Save the description on this same click so it's persisted before she leaves
    startSaveExtraDesc(async () => {
      const result = await saveExtraPrintAction(trimmed);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      try {
        await navigator.clipboard.writeText(extraPrompt);
        setExtraPromptCopied(true);
        window.setTimeout(() => setExtraPromptCopied(false), 3500);
      } catch {
        /* fallthrough */
      }
      window.open(GEMINI_URL, "_blank", "noopener,noreferrer");
    });
  }

  async function handleExtraRenderUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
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
    startSaveExtraRender(async () => {
      const result = await saveExtraPrint3DRenderAction(dataUrl);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setExtraPrint3DRenderUrl(result.url);
    });
  }

  function handleExtraRenderReplace() {
    const ok = window.confirm("Replace the extra-print 3D-render image?");
    if (!ok) return;
    startSaveExtraRender(async () => {
      await clearExtraPrint3DRenderAction();
      setExtraPrint3DRenderUrl(null);
    });
  }

  async function handleExtra3DUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    startSaveExtra3D(async () => {
      const result = await saveExtraPrint3DAction(fd);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setExtraPrint3DUrl(result.url);
    });
  }

  function handleExtra3DReplace() {
    const ok = window.confirm("Replace the extra-print 3D model?");
    if (!ok) return;
    startSaveExtra3D(async () => {
      await clearExtraPrint3DAction();
      setExtraPrint3DUrl(null);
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
      "Start Day 2 over? This clears your vibe image, logos, and all Day 2 uploads. Your brand name and Day 1 work stay. Can't be undone."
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

  // Required: vibe (page-level gate), 2D logo, 3D render, 3D model, extra print description.
  // Required: 2D logo + 3D logo render + 3D logo model.
  // Block 5 (extra print) and blocks 6+7 are fully optional.
  const submitReady =
    Boolean(logo2DUrl) &&
    Boolean(logo3DRenderUrl) &&
    Boolean(logo3DUrl);

  return (
    <div className="d2-shell">
      {/* Recap row */}
      <section className="d2l-recap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={vibeImageUrl} alt="Your vibe image" className="d2l-recap-vibe" />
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

      {/* 3D-RENDER PROMPT + UPLOAD — turns the 2D logo into a sculpted
          object image that Meshy can convert. */}
      {logo2DUrl && (
        <section className="d2-block">
          <header className="d2-block-head">
            <span className="d2-block-n">3</span>
            <h2 className="d2-block-title">Re-render your logo in 3D</h2>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              Now we ask Gemini to turn your 2D logo into a sculpted 3D-looking
              version. Copy the prompt below, open Gemini, paste it,{" "}
              <b>upload your 2D logo image too</b>, and Gemini will give back a
              dimensional version. That&apos;s what Meshy needs.
            </p>

            <div className="d2-preview">
              <p className="d2-preview-eyebrow">3D-render prompt · live</p>
              <pre className="d2-preview-body">{renderPrompt}</pre>
            </div>

            <div className="d2-actions">
              <button
                type="button"
                className="v3-glossy"
                onClick={copyRenderAndOpenGemini}
                disabled={isLocked}
              >
                Copy prompt & open Gemini →
              </button>
              {renderCopied && (
                <span className="d2-copied">
                  ✓ Copied. Paste it in Gemini + upload your logo.
                </span>
              )}
            </div>

            <div className="d2-upload">
              <p className="d2-upload-eyebrow">When Gemini sends you the 3D-looking image</p>
              <p className="d2-upload-sub">
                Download it. Then upload it here.
              </p>

              {logo3DRenderUrl ? (
                <div className="d2-upload-done">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logo3DRenderUrl}
                    alt="Your 3D-render of the logo"
                    className="d2-vibe-thumb"
                  />
                  <button
                    type="button"
                    className="v3-soft-btn"
                    onClick={handle3DRenderReplace}
                    disabled={savingRender || isLocked}
                  >
                    ↺ Replace
                  </button>
                </div>
              ) : (
                <label className="d2-upload-cta">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handle3DRenderUpload}
                    hidden
                    disabled={savingRender || isLocked}
                  />
                  <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                    {savingRender ? "Uploading…" : "Upload 3D-render image"}
                  </span>
                </label>
              )}
            </div>
          </div>
        </section>
      )}

      {/* MESHY BLOCK — feed the 3D-render image into Meshy's Image-to-3D */}
      {logo3DRenderUrl && (
        <section className="d2-block">
          <header className="d2-block-head">
            <span className="d2-block-n">4</span>
            <h2 className="d2-block-title">Turn it into a real 3D model</h2>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              Open Meshy. Use <i>Image to 3D</i>. Upload the <b>3D-render
              image</b> from the previous step (the one that looks like a
              sculpted object). Generate the 3D model. Download the{" "}
              <i>.glb</i> (or .obj / .stl / .fbx) file and bring it back here.
            </p>
            <a
              href={MESHY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="v3-soft-btn"
              style={{ alignSelf: "flex-start" }}
            >
              Open Meshy.ai ↗
            </a>

            {logo3DUrl ? (
              <div className="d2-upload-done">
                <div className="d2l-3d-pill">
                  <span aria-hidden>🧊</span> 3D logo saved
                </div>
                <a
                  href={logo3DUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v3-soft-btn"
                >
                  Open file ↗
                </a>
                <button
                  type="button"
                  className="v3-soft-btn"
                  onClick={handle3DReplace}
                  disabled={saving3D || isLocked}
                >
                  ↺ Replace
                </button>
              </div>
            ) : (
              <label className="d2-upload-cta">
                <input
                  type="file"
                  accept=".glb,.obj,.stl,.fbx"
                  onChange={handle3DUpload}
                  hidden
                  disabled={saving3D || isLocked}
                />
                <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                  {saving3D ? "Uploading…" : "Upload 3D file (.glb / .obj)"}
                </span>
              </label>
            )}
          </div>
        </section>
      )}

      {/* EXTRA PRINT — DESCRIBE */}
      {logo3DUrl && (
        <section className="d2-block">
          <header className="d2-block-head">
            <span className="d2-block-n">5</span>
            <h2 className="d2-block-title">Extra print — describe your bonus</h2>
            <span className="d2-optional-badge">Optional</span>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              Pick ONE extra brand thing you want 3D-printed at camp. A charm,
              a tiny figurine, a set of stars, a shape from your moodboard —
              anything brand-related. Describe it in a sentence.
            </p>
            <textarea
              className="d2-textarea"
              value={extraPrintDesc}
              onChange={(e) => setExtraPrintDesc(e.target.value.slice(0, EXTRA_PRINT_MAX_LEN))}
              onBlur={saveExtraDesc}
              placeholder="e.g. a small charm shaped like three stacked stars from my brand"
              maxLength={EXTRA_PRINT_MAX_LEN}
              rows={3}
              disabled={savingExtraDesc || isLocked}
            />
            <p className="d2-counter">
              {extraPrintDesc.trim().length} / {EXTRA_PRINT_MAX_LEN}
              {savingExtraDesc && "  ·  Saving…"}
              {extraDescSaved && !savingExtraDesc && "  ·  ✓ Saved"}
            </p>
          </div>
        </section>
      )}

      {/* EXTRA PRINT — 3D RENDER — shows as soon as she types something */}
      {extraPrintDesc.trim().length >= 2 && (
        <section className="d2-block">
          <header className="d2-block-head">
            <span className="d2-block-n">6</span>
            <h2 className="d2-block-title">
              Make your extra print 3D in Gemini
            </h2>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              Gemini turns your description into a simple, all-white,
              easy-to-print 3D-looking image. Copy the prompt, paste in
              Gemini, then upload what it makes.
            </p>

            <div className="d2-preview">
              <p className="d2-preview-eyebrow">Extra print prompt · live</p>
              <pre className="d2-preview-body">{extraPrompt}</pre>
            </div>

            <div className="d2-actions">
              <button
                type="button"
                className="v3-glossy"
                onClick={copyExtraPromptAndOpenGemini}
                disabled={savingExtraDesc || isLocked}
              >
                {savingExtraDesc
                  ? "Saving…"
                  : "Copy prompt & open Gemini →"}
              </button>
              {extraPromptCopied && (
                <span className="d2-copied">
                  ✓ Copied. Paste it in Gemini.
                </span>
              )}
            </div>

            {extraPrint3DRenderUrl ? (
              <div className="d2-upload-done">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={extraPrint3DRenderUrl}
                  alt="Your extra print 3D-render"
                  className="d2-vibe-thumb"
                />
                <button
                  type="button"
                  className="v3-soft-btn"
                  onClick={handleExtraRenderReplace}
                  disabled={savingExtraRender || isLocked}
                >
                  ↺ Replace
                </button>
              </div>
            ) : (
              <label className="d2-upload-cta">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleExtraRenderUpload}
                  hidden
                  disabled={savingExtraRender || isLocked}
                />
                <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                  {savingExtraRender
                    ? "Uploading…"
                    : "Upload Gemini's 3D image"}
                </span>
              </label>
            )}
          </div>
        </section>
      )}

      {/* EXTRA PRINT — MESHY 3D MODEL — shows once she has the 3D render */}
      {extraPrint3DRenderUrl && (
        <section className="d2-block">
          <header className="d2-block-head">
            <span className="d2-block-n">7</span>
            <h2 className="d2-block-title">
              Turn it into a 3D model in Meshy
            </h2>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              Drop your extra-print 3D-render image into Meshy.ai Image-to-3D,
              download the .glb (or .obj / .stl / .fbx), and upload it here.
            </p>
            <a
              href={MESHY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="v3-soft-btn"
              style={{ alignSelf: "flex-start" }}
            >
              Open Meshy.ai ↗
            </a>

            {extraPrint3DUrl ? (
              <div className="d2-upload-done">
                <div className="d2l-3d-pill">
                  <span aria-hidden>🎁</span> Extra print model saved
                </div>
                <a
                  href={extraPrint3DUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v3-soft-btn"
                >
                  Open file ↗
                </a>
                <button
                  type="button"
                  className="v3-soft-btn"
                  onClick={handleExtra3DReplace}
                  disabled={savingExtra3D || isLocked}
                >
                  ↺ Replace
                </button>
              </div>
            ) : (
              <label className="d2-upload-cta">
                <input
                  type="file"
                  accept=".glb,.obj,.stl,.fbx"
                  onChange={handleExtra3DUpload}
                  hidden
                  disabled={savingExtra3D || isLocked}
                />
                <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                  {savingExtra3D
                    ? "Uploading…"
                    : "Upload 3D file (.glb / .obj)"}
                </span>
              </label>
            )}
          </div>
        </section>
      )}

      {/* SUBMIT — shown once required work is done. Block 5+6+7 are all optional. */}
      {logo3DUrl && !isLocked && (
        <div className="d2-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 2 →"}
          </button>
          {(!extraPrintDesc.trim() || !extraPrint3DRenderUrl || !extraPrint3DUrl) && (
            <p className="d2-continue-hint">
              The extra print section is optional — skip it if you want.
            </p>
          )}
        </div>
      )}

      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Day 2. Done. Your brand has a face. Tomorrow we build the thing.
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
          message="Your brand has a face. Logo locked in. Tomorrow we build the thing."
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
