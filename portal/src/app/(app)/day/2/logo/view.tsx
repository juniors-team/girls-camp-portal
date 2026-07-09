"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogoConfigBuilder } from "@/components/logo-config/LogoConfigBuilder";
import { Celebration } from "@/components/celebration/Celebration";
import { fileToJpegDataUrl } from "@/lib/photo";
import { copyThenOpen } from "@/lib/clipboard";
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
  createExtraPrint3DUploadUrlAction,
  createLogo3DUploadUrlAction,
  editDay2Action,
  recordExtraPrint3DAction,
  recordLogo3DAction,
  redoDay2Action,
  saveExtraPrint3DRenderAction,
  saveExtraPrintAction,
  saveLogo2DAction,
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

// Browser-side 3D upload input: single 3D files + Meshy's zipped bundle.
const THREE_D_ACCEPT = ".glb,.obj,.stl,.fbx,.zip";

/**
 * PUT a file straight to Supabase via a signed upload URL. Bypasses the
 * Vercel serverless request-body cap (~4.5MB) that blocked large 3D files.
 */
async function putToSignedUrl(uploadUrl: string, file: File): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "content-type": file.type || "application/octet-stream",
      "x-upsert": "true",
    },
    body: file,
  });
  if (!res.ok) {
    throw new Error(`Upload failed (${res.status}). Try again.`);
  }
}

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
Take the logo image I'm uploading (the 2D logo for "${brandName}") and re-render it as a SIMPLE, SOLID 3D object in plain white material, designed to 3D-print easily. Keep my logo's silhouette, but simplify it into a chunky, sculptable form.

MATERIAL — PURE WHITE ONLY
- Plain matte white, like unpainted PLA or white plaster. One uniform material.
- NO colors, gradients, patterns, or surface decoration.

FORM — FOR EASY 3D PRINTING
- Simple, chunky, low-detail — like a child-friendly toy or paperweight.
- Thick rounded edges; no sharp corners, thin pieces, spindly arms, or fragile overhangs.
- One continuous solid mass — no floating/disconnected parts. Flat-ish bottom so it stands.
- Simplify fine details into bigger shapes; render any letters as chunky raised 3D letters.

MOOD
The brand feels ${feelings.join(", ")} — let that show in the proportions, but keep the geometry simple.

COMPOSITION — CRITICAL FOR MESHY
- Square. Single subject, centered, photographed FRONT-ON (not isometric or angled).
- Solid pure-white or light-grey background — no texture or gradient. ~25% padding.
- Soft, even front lighting; gentle shading, no harsh shadows or spotlights. Object only.

DO NOT INCLUDE
No color, painted details, decals, or surface text. No scenery, ground, mockups, props, extra copies, bokeh, flares, or watermarks. No thin/fragile geometry.

GOAL
A clean, all-white 3D form that reads as a printable sculpture of my logo. Simple solid geometry, pure white, even front-on light, neutral background — those four matter most.`;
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
      ? `It's for "${brandName}" (which feels ${feelings.join(", ")}) — let that show in the shape, but keep it simple.`
      : `It's an extra piece for the brand "${brandName}".`;
  return `Generate an image:

A single, solid 3D object of ${desc} — an extra brand piece to be 3D-printed at camp. ${moodLine}

Make it:
- Pure matte WHITE only — no color, patterns, or decoration (like unpainted PLA or white plaster).
- Simple and chunky — thick rounded edges, no thin or fragile parts. Fuse any multiples (e.g. "three stars") into one connected piece on a flat, stable base. Turn fine details into bigger shapes; render any text as chunky raised 3D letters.
- Front-on and centered on a plain white background, with soft even lighting and ~25% padding all around. Just the object — nothing else.

Keep it simple, solid, white, and front-on — that's what makes it easy for Meshy.ai to convert and easy to print.`;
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

  function saveAndOpenGemini() {
    setError(null);
    // Copy (while focused) then open Gemini (in-gesture) — see copyThenOpen.
    copyThenOpen(logoPrompt, GEMINI_URL).then((ok) => {
      if (!ok) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3500);
    });
    // Persist config best-effort — the prompt is already built client-side and
    // autosave has been running, so a save hiccup must never strand her.
    startSaveCfg(async () => {
      await saveLogoConfigAction(cfg);
    });
  }

  function copyRenderAndOpenGemini() {
    setError(null);
    copyThenOpen(renderPrompt, GEMINI_URL).then((ok) => {
      if (!ok) return;
      setRenderCopied(true);
      window.setTimeout(() => setRenderCopied(false), 3500);
    });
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
    startSave3D(async () => {
      const signed = await createLogo3DUploadUrlAction(file.name, file.size);
      if ("error" in signed) {
        setError(signed.error);
        return;
      }
      try {
        await putToSignedUrl(signed.uploadUrl, file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
        return;
      }
      const result = await recordLogo3DAction(signed.path, signed.ext);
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

  // Auto-save the extra-print description (debounced) so a reload while
  // the textarea has focus doesn't lose it — onBlur alone isn't enough.
  useEffect(() => {
    if (isLocked) return;
    const trimmed = extraPrintDesc.trim();
    if (trimmed.length < 2) return;
    const t = window.setTimeout(() => {
      startSaveExtraDesc(async () => {
        await saveExtraPrintAction(trimmed);
      });
    }, 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraPrintDesc]);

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

  function copyExtraPromptAndOpenGemini() {
    setError(null);
    const trimmed = extraPrintDesc.trim();
    if (trimmed.length < 2) {
      setError("Describe what you want printed first.");
      return;
    }
    copyThenOpen(extraPrompt, GEMINI_URL).then((ok) => {
      if (!ok) return;
      setExtraPromptCopied(true);
      window.setTimeout(() => setExtraPromptCopied(false), 3500);
    });
    // Persist the description best-effort so a save hiccup never strands her.
    startSaveExtraDesc(async () => {
      await saveExtraPrintAction(trimmed);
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
    startSaveExtra3D(async () => {
      const signed = await createExtraPrint3DUploadUrlAction(
        file.name,
        file.size
      );
      if ("error" in signed) {
        setError(signed.error);
        return;
      }
      try {
        await putToSignedUrl(signed.uploadUrl, file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
        return;
      }
      const result = await recordExtraPrint3DAction(signed.path, signed.ext);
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

  // Required to finish Day 2: 2D logo + 3D-render image (both from Gemini).
  // The Meshy 3D model (logo3DUrl) is OPTIONAL — Meshy can be flaky, so she
  // can submit without it. Extra print (blocks 5-7) is optional too.
  const submitReady =
    Boolean(logo2DUrl) &&
    Boolean(logo3DRenderUrl);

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
            <span className="d2-optional-badge">Optional</span>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              This step is a bonus — if Meshy won&apos;t cooperate, you can skip
              it and still finish Day 2. Open Meshy. Use <i>Image to 3D</i>. Upload the <b>3D-render
              image</b> from the previous step (the one that looks like a
              sculpted object). Generate the 3D model, then download it — a{" "}
              <i>.glb / .obj / .stl / .fbx</i> file, or the whole{" "}
              <i>.zip</i> bundle — and bring it back here.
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
                  accept={THREE_D_ACCEPT}
                  onChange={handle3DUpload}
                  hidden
                  disabled={saving3D || isLocked}
                />
                <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                  {saving3D ? "Uploading…" : "Upload 3D file (.glb / .stl / .zip)"}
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
              download the model (.glb / .obj / .stl / .fbx, or the .zip
              bundle), and upload it here.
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
                  accept={THREE_D_ACCEPT}
                  onChange={handleExtra3DUpload}
                  hidden
                  disabled={savingExtra3D || isLocked}
                />
                <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                  {savingExtra3D
                    ? "Uploading…"
                    : "Upload 3D file (.glb / .stl / .zip)"}
                </span>
              </label>
            )}
          </div>
        </section>
      )}

      {/* SUBMIT — shown once the required Gemini work is done (2D logo +
          3D-render image). The Meshy 3D model (block 4) and the extra-print
          blocks (5-7) are all optional. */}
      {logo3DRenderUrl && !isLocked && (
        <div className="d2-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 2 →"}
          </button>
          {!logo3DUrl && (
            <p className="d2-continue-hint">
              No Meshy 3D model yet? That&apos;s okay — it&apos;s optional. You
              can submit now and add it later.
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
