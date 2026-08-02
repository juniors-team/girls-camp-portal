"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { fileToJpegDataUrl } from "@/lib/photo";
import { copyThenOpen } from "@/lib/clipboard";
import { useRayda } from "@/components/rayda-context";
import { EXTRA_PRINT_MAX_LEN } from "@/lib/day-2-types";
import {
  clearExtraPrint3DAction,
  clearExtraPrint3DRenderAction,
  clearLogo3DAction,
  clearLogo3DRenderAction,
  createExtraPrint3DUploadUrlAction,
  createLogo3DUploadUrlAction,
  editDay3Action,
  recordExtraPrint3DAction,
  recordLogo3DAction,
  redoDay3Action,
  saveExtraPrint3DRenderAction,
  saveExtraPrintAction,
  saveLogo3DRenderAction,
  submitDay3Action,
} from "./actions";
import "../2/day2.css";
import "../2/logo/logo.css";
import "./make3d.css";
import "@/components/prompt-builder/prompt-builder.css";

type Props = {
  brandName: string;
  logo2DUrl: string;
  feelings: string[];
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
  "Your logo's flat right now. Today we give it depth in two parts — Part A: make 3D-looking pictures in Gemini. Part B: turn them into real 3D models on Meshy.";

/**
 * Tells Gemini "take the 2D logo I'm uploading and re-render it as a sculpted
 * 3D object" — the output image then goes into Meshy's image-to-3D pipeline.
 */
function build3DRenderPrompt({
  brandName,
  feelings,
}: {
  brandName: string;
  feelings: string[];
}): string {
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
 * as the logo 3D-render, but the subject is whatever the girl described.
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

export function Day3View({
  brandName,
  logo2DUrl,
  feelings,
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

  const [savingRender, startSaveRender] = useTransition();
  const [saving3D, startSave3D] = useTransition();
  const [savingExtraDesc, startSaveExtraDesc] = useTransition();
  const [savingExtraRender, startSaveExtraRender] = useTransition();
  const [savingExtra3D, startSaveExtra3D] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [error, setError] = useState<string | null>(null);
  const [renderCopied, setRenderCopied] = useState(false);
  const [extraPromptCopied, setExtraPromptCopied] = useState(false);
  const [extraDescSaved, setExtraDescSaved] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const renderPrompt = useMemo(
    () => build3DRenderPrompt({ brandName, feelings }),
    [brandName, feelings]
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

  function copyRenderAndOpenGemini() {
    setError(null);
    copyThenOpen(renderPrompt, GEMINI_URL).then((ok) => {
      if (!ok) return;
      setRenderCopied(true);
      window.setTimeout(() => setRenderCopied(false), 3500);
    });
  }

  async function handle3DRenderUpload(e: React.ChangeEvent<HTMLInputElement>) {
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

  // Auto-save the extra-print description (debounced).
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
      const result = await submitDay3Action();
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
      const result = await editDay3Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Start Day 3 over? This clears your 3D renders, 3D models, and extra-print idea. Your 2D logo from Day 2 stays. Can't be undone."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay3Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  // Required to finish Day 3: the 3D-render image (from Gemini). The Meshy 3D
  // model (logo3DUrl) is OPTIONAL — Meshy can be flaky. Extra print is optional.
  const submitReady = Boolean(logo3DRenderUrl);

  return (
    <div className="d2-shell">
      {/* Recap row — the 2D logo from Day 2 is the input */}
      <section className="d2l-recap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo2DUrl} alt="Your 2D logo" className="d2l-recap-vibe" />
        <div className="d2l-recap-meta">
          <p className="d2l-recap-eyebrow">From Day 2</p>
          <p className="d2l-recap-brand">{brandName}</p>
          <p className="d2l-recap-tone">
            <i>Today:</i> turn this flat logo into a real 3D model.
          </p>
        </div>
      </section>

      {/* ══════════ PART A — MAKE YOUR 3D IMAGES (GEMINI) ══════════ */}
      <div className="d3-part">
        <span className="d3-part-badge">Part A</span>
        <div>
          <p className="d3-part-title">Make your 3D images</p>
          <p className="d3-part-sub">
            Use Gemini to turn your logo (and a bonus) into 3D-looking pictures.
          </p>
        </div>
      </div>

      {/* A1 — LOGO 3D-RENDER PROMPT + UPLOAD */}
      <section className="d2-block">
        <header className="d2-block-head">
          <span className="d2-block-n">1</span>
          <h2 className="d2-block-title">Re-render your logo in 3D</h2>
        </header>
        <div className="d2-block-body">
          <p className="d2-helper">
            First we ask Gemini to turn your 2D logo into a sculpted
            3D-looking version. Copy the prompt below, open Gemini, paste it,{" "}
            <b>upload your 2D logo image too</b>, and Gemini will give back a
            dimensional version. That&apos;s the picture Meshy needs in Part B.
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
            <p className="d2-upload-eyebrow">
              When Gemini sends you the 3D-looking image
            </p>
            <p className="d2-upload-sub">Download it. Then upload it here.</p>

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

      {/* A2 — EXTRA PRINT: DESCRIBE (optional) */}
      {logo3DRenderUrl && (
        <section className="d2-block">
          <header className="d2-block-head">
            <span className="d2-block-n">2</span>
            <h2 className="d2-block-title">Extra print — describe your bonus</h2>
            <span className="d2-optional-badge">Optional</span>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              Pick ONE extra brand thing you want 3D-printed at camp. A charm, a
              tiny figurine, a set of stars, a shape from your moodboard —
              anything brand-related. Describe it in a sentence.
            </p>
            <textarea
              className="d2-textarea"
              value={extraPrintDesc}
              onChange={(e) =>
                setExtraPrintDesc(e.target.value.slice(0, EXTRA_PRINT_MAX_LEN))
              }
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

      {/* A3 — EXTRA PRINT: 3D RENDER */}
      {extraPrintDesc.trim().length >= 2 && (
        <section className="d2-block">
          <header className="d2-block-head">
            <span className="d2-block-n">3</span>
            <h2 className="d2-block-title">Make your extra print 3D in Gemini</h2>
          </header>
          <div className="d2-block-body">
            <p className="d2-helper">
              Gemini turns your description into a simple, all-white,
              easy-to-print 3D-looking image. Copy the prompt, paste in Gemini,
              then upload what it makes.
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
                {savingExtraDesc ? "Saving…" : "Copy prompt & open Gemini →"}
              </button>
              {extraPromptCopied && (
                <span className="d2-copied">✓ Copied. Paste it in Gemini.</span>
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
                  {savingExtraRender ? "Uploading…" : "Upload Gemini's 3D image"}
                </span>
              </label>
            )}
          </div>
        </section>
      )}

      {/* ══════════ PART B — CONVERT TO 3D MODELS (MESHY) ══════════ */}
      {logo3DRenderUrl && (
        <>
          <div className="d3-part">
            <span className="d3-part-badge">Part B</span>
            <div>
              <p className="d3-part-title">Convert to 3D models on Meshy</p>
              <p className="d3-part-sub">
                Now take those pictures and turn them into real 3D models on
                Meshy.ai — Image to 3D.
              </p>
            </div>
          </div>

          {/* B1 — LOGO: MESHY 3D MODEL (optional) */}
          <section className="d2-block">
            <header className="d2-block-head">
              <span className="d2-block-n">1</span>
              <h2 className="d2-block-title">Turn your logo into a 3D model</h2>
              <span className="d2-optional-badge">Optional</span>
            </header>
            <div className="d2-block-body">
              <p className="d2-helper">
                Open Meshy → <i>Image to 3D</i>, upload your logo 3D-render image
                from Part A, then download the model (<i>.glb / .obj / .stl /
                .fbx</i>, or the <i>.zip</i> bundle) and upload it here. Skippable
                if Meshy won&apos;t cooperate.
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

          {/* B2 — EXTRA PRINT: MESHY 3D MODEL */}
          {extraPrint3DRenderUrl && (
            <section className="d2-block">
              <header className="d2-block-head">
                <span className="d2-block-n">2</span>
                <h2 className="d2-block-title">Turn your extra print into a 3D model</h2>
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
        </>
      )}

      {/* SUBMIT — shown once the required 3D-render image is uploaded. */}
      {logo3DRenderUrl && !isLocked && (
        <div className="d2-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 3 →"}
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
        <div
          className="pb-locked-banner"
          style={{ position: "relative", zIndex: 5 }}
        >
          <span>Day 3. Done. Your logo is 3D. Tomorrow we build the thing.</span>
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
        <p
          className="d2-error"
          role="alert"
          style={{ position: "relative", zIndex: 5 }}
        >
          {error}
        </p>
      )}

      {showCelebration && (
        <Celebration
          title="Day 3 done!"
          message="Your logo left the page — it's a real 3D model now. Tomorrow we build the thing."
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
