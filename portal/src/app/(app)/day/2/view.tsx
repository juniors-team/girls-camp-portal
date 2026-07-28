"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Day1RecapCard } from "@/components/day-recap/Day1RecapCard";
import { ChipCloud } from "@/components/chip-cloud/ChipCloud";
import {
  HexPaletteInput,
  paletteIsComplete,
} from "@/components/hex-palette/HexPaletteInput";
import { fileToJpegDataUrl } from "@/lib/photo";
import { copyThenOpen } from "@/lib/clipboard";
import {
  TONE_CHIPS_DEFAULT,
  FEELING_CHIPS_DEFAULT,
  deriveBrandName as sharedDeriveBrandName,
  type AudienceDetail,
  type ColorPalette,
} from "@/lib/day-2-types";
import { useRayda } from "@/components/rayda-context";
import {
  addCustomChipAction,
  autosaveBrandIdentityAction,
  clearVibeImageAction,
  saveBrandIdentityAction,
  saveVibeImageAction,
} from "./actions";
import { SaveStatus, type SaveState } from "@/components/save-status";
import "./day2.css";

// Subset of PromptContext.brand used on Day 2 Page A. Comes from the
// shared buildPromptContext() helper so future days don't drift.
type Day1Brand = {
  name: string | null;
  description: string | null;
  targetAudience: string | null;
  brandStory: string | null;
};

type Props = {
  day1: Day1Brand;
  initialAudience: AudienceDetail;
  initialTone: string[];
  initialColors: ColorPalette;
  initialFeelings: string[];
  customChipsTone: string[];
  customChipsFeeling: string[];
  vibeImageUrl: string | null;
};

const COOLORS_URL = "https://coolors.co/generate";
const GEMINI_URL = "https://gemini.google.com/app";

const RAYDA_INTRO =
  "Day 1 in the bag. Today we give your brand a face — audience, tone, colors, feeling. Then we'll get Gemini to build your moodboard.";

function audienceComplete(a: AudienceDetail): boolean {
  return (
    a.ageRange.trim().length > 0 &&
    a.caresAbout.trim().length > 0 &&
    a.spendsTimeAt.trim().length > 0
  );
}

export function Day2BrandIdentityView({
  day1,
  initialAudience,
  initialTone,
  initialColors,
  initialFeelings,
  customChipsTone,
  customChipsFeeling,
  vibeImageUrl: initialVibeUrl,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [audience, setAudience] = useState<AudienceDetail>(initialAudience);
  const [tone, setTone] = useState<string[]>(initialTone);
  const [colors, setColors] = useState<ColorPalette>(initialColors);
  const [feelings, setFeelings] = useState<string[]>(initialFeelings);
  const [customTone, setCustomTone] = useState<string[]>(customChipsTone);
  const [customFeel, setCustomFeel] = useState<string[]>(customChipsFeeling);

  const [vibeImageUrl, setVibeImageUrl] = useState<string | null>(initialVibeUrl);
  const [savingVibe, startSaveVibe] = useTransition();
  const [vibeError, setVibeError] = useState<string | null>(null);

  const [savingDraft, startDraftSave] = useTransition();
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // ── Autosave (debounced) — persists partial work so a refresh never
  // loses anything. Skips the first run (initial state already matches
  // the server) and never fights the strict copy-to-Gemini save. ──
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const hasMounted = useRef(false);
  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    setSaveState("saving");
    const t = window.setTimeout(() => {
      void (async () => {
        const result = await autosaveBrandIdentityAction({
          audienceDetail: audience,
          tone,
          brandColors: colors,
          feelingWords: feelings,
        });
        setSaveState("error" in result ? "error" : "saved");
      })();
    }, 700);
    return () => window.clearTimeout(t);
  }, [audience, tone, colors, feelings]);

  // Live-built vibe-image prompt — updates as fields fill.
  const vibePrompt = useMemo(
    () => buildVibePrompt({ day1, audience, tone, colors, feelings }),
    [day1, audience, tone, colors, feelings]
  );
  const derivedName = useMemo(() => deriveBrandName(day1), [day1]);

  const allBlocksValid =
    audienceComplete(audience) &&
    tone.length === 3 &&
    paletteIsComplete(colors) &&
    feelings.length === 3;

  function saveAndCopy() {
    if (!allBlocksValid) return;
    setDraftError(null);
    // Copy (while focused) then open Gemini (in-gesture) — see copyThenOpen.
    // Don't gate this on the save: the prompt is built client-side, so she
    // must always reach Gemini with it copied even if persistence hiccups.
    copyThenOpen(vibePrompt, GEMINI_URL).then((ok) => {
      if (!ok) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3500);
    });
    // Persist her identity in the background (Page A has no autosave). Surface
    // an error if it fails — she'll see it when she comes back to this tab.
    startDraftSave(async () => {
      const result = await saveBrandIdentityAction({
        audienceDetail: audience,
        tone,
        brandColors: colors,
        feelingWords: feelings,
      });
      if ("error" in result) {
        setDraftError(result.error);
      }
    });
  }

  async function handleVibeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setVibeError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    let dataUrl: string;
    try {
      dataUrl = await fileToJpegDataUrl(file);
    } catch (err) {
      setVibeError(err instanceof Error ? err.message : "Couldn't read file.");
      return;
    }
    startSaveVibe(async () => {
      const result = await saveVibeImageAction(dataUrl);
      if ("error" in result) {
        setVibeError(result.error);
        return;
      }
      setVibeImageUrl(result.url);
    });
  }

  function handleReplaceVibe() {
    const ok = window.confirm(
      "Replace your moodboard? The current one will be deleted."
    );
    if (!ok) return;
    startSaveVibe(async () => {
      const result = await clearVibeImageAction();
      if ("error" in result) {
        setVibeError(result.error);
        return;
      }
      setVibeImageUrl(null);
    });
  }

  async function addToneChip(c: string) {
    setCustomTone((prev) => (prev.includes(c) ? prev : [...prev, c]));
    await addCustomChipAction("tone", c);
  }
  async function addFeelChip(c: string) {
    setCustomFeel((prev) => (prev.includes(c) ? prev : [...prev, c]));
    await addCustomChipAction("feelingWords", c);
  }

  return (
    <div className="d2-shell">
      <Day1RecapCard
        brandName={day1.name}
        idea={day1.description}
        targetAudience={day1.targetAudience}
        brandStory={day1.brandStory}
      />

      {!day1.name && (
        <div
          style={{
            background: "#FFFBE0",
            border: "1.5px solid rgba(217, 182, 51, 0.45)",
            borderRadius: 16,
            padding: "12px 16px",
            fontFamily: "var(--font-hand)",
            fontSize: 14,
            color: "var(--charcoal)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span aria-hidden>⚠️</span>
          {derivedName ? (
            <>
              Your brand doesn&apos;t have a name on file — I&apos;m using{" "}
              <b>&ldquo;{derivedName}&rdquo;</b> from your Day 1 description.
              Want to lock it in?{" "}
              <Link
                href="/day/1"
                style={{ color: "var(--pink-cherry)", fontWeight: 700 }}
              >
                Edit Day 1 →
              </Link>
            </>
          ) : (
            <>
              Your brand needs a name before we ask Gemini.{" "}
              <Link
                href="/day/1"
                style={{ color: "var(--pink-cherry)", fontWeight: 700 }}
              >
                Set it on Day 1 →
              </Link>
            </>
          )}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          position: "sticky",
          top: 8,
          zIndex: 20,
          pointerEvents: "none",
        }}
      >
        <SaveStatus state={saveState} />
      </div>

      {/* AUDIENCE */}
      <Block n={1} title="Audience deep-dive">
        <Field
          label="Age range"
          helper="Roughly how old are they? e.g. 8–12, late 20s, grandparents."
          value={audience.ageRange}
          onChange={(v) => setAudience({ ...audience, ageRange: v })}
          maxLength={60}
          placeholder="e.g. 8–12"
          short
        />
        <Field
          label="What do they care about most?"
          helper="One sentence. Be specific — what hits their heart?"
          value={audience.caresAbout}
          onChange={(v) => setAudience({ ...audience, caresAbout: v })}
          maxLength={200}
          placeholder="e.g. fairness, friends, and looking out for the underdog"
        />
        <Field
          label="Where do they spend time?"
          helper="Physical or online. Where do you find them?"
          value={audience.spendsTimeAt}
          onChange={(v) => setAudience({ ...audience, spendsTimeAt: v })}
          maxLength={150}
          placeholder="e.g. TikTok, school yard, library reading corner"
        />
      </Block>

      {/* TONE */}
      <Block n={2} title="Tone — pick 3">
        <p className="d2-helper">
          How does your brand sound? Pick 3 chips that fit.
        </p>
        <ChipCloud
          defaults={TONE_CHIPS_DEFAULT}
          customChips={customTone}
          value={tone}
          onChange={setTone}
          maxSelect={3}
          onAddCustom={(c) => void addToneChip(c)}
        />
      </Block>

      {/* COLORS */}
      <Block n={3} title="Colors">
        <p className="d2-helper">
          Open <i>coolors.co</i>. Generate a palette. Pick 3 you love. Copy the
          hex codes and paste them below.
        </p>
        <a
          href={COOLORS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="v3-soft-btn"
          style={{ alignSelf: "flex-start" }}
        >
          Open coolors.co ↗
        </a>
        <HexPaletteInput value={colors} onChange={setColors} />
      </Block>

      {/* FEELING WORDS */}
      <Block n={4} title="Feeling words — pick 3">
        <p className="d2-helper">
          How does your brand FEEL? Same rule — pick 3.
        </p>
        <ChipCloud
          defaults={FEELING_CHIPS_DEFAULT}
          customChips={customFeel}
          value={feelings}
          onChange={setFeelings}
          maxSelect={3}
          onAddCustom={(c) => void addFeelChip(c)}
        />
      </Block>

      {/* VIBE IMAGE STAGE */}
      <Block n={5} title="The moodboard">
        <p className="d2-helper">
          Now we ask Gemini to build a MOODBOARD of your brand — a collage of
          photos, colors, and little icons. Not a logo — just the vibe.
        </p>

        <div className="d2-preview">
          <p className="d2-preview-eyebrow">Your prompt · live</p>
          {allBlocksValid ? (
            <pre className="d2-preview-body">{vibePrompt}</pre>
          ) : (
            <p className="d2-preview-empty">
              Fill blocks 1–4 to see your prompt assemble.
            </p>
          )}
        </div>

        <div className="d2-actions">
          <button
            type="button"
            className="v3-glossy"
            onClick={saveAndCopy}
            disabled={!allBlocksValid || savingDraft}
          >
            {savingDraft
              ? "Saving…"
              : "Copy prompt & open Gemini →"}
          </button>
          {copied && (
            <span className="d2-copied">
              ✓ Copied. Paste it in Gemini.
            </span>
          )}
        </div>
        {draftError && (
          <p className="d2-error" role="alert">
            {draftError}
          </p>
        )}

        {/* Upload affordance */}
        <div className="d2-upload">
          <p className="d2-upload-eyebrow">When Gemini gives you the image</p>
          <p className="d2-upload-sub">
            Download it. Then upload it here so we save it to your brand kit.
          </p>

          {vibeImageUrl ? (
            <div className="d2-upload-done">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={vibeImageUrl}
                alt="Your moodboard"
                className="d2-vibe-thumb"
              />
              <button
                type="button"
                className="v3-soft-btn"
                onClick={handleReplaceVibe}
                disabled={savingVibe}
              >
                ↺ Replace
              </button>
            </div>
          ) : (
            <label className="d2-upload-cta">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleVibeUpload}
                hidden
                disabled={savingVibe}
              />
              <span className="v3-glossy" style={{ pointerEvents: "none" }}>
                {savingVibe ? "Uploading…" : "Upload moodboard"}
              </span>
            </label>
          )}
          {vibeError && (
            <p className="d2-error" role="alert">
              {vibeError}
            </p>
          )}
        </div>
      </Block>

      {vibeImageUrl && (
        <div className="d2-continue">
          <Link href="/day/2/logo" className="v3-glossy">
            Continue to logo →
          </Link>
        </div>
      )}
    </div>
  );
}

function Block({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="d2-block">
      <header className="d2-block-head">
        <span className="d2-block-n">{n}</span>
        <h2 className="d2-block-title">{title}</h2>
      </header>
      <div className="d2-block-body">{children}</div>
    </section>
  );
}

function Field({
  label,
  helper,
  value,
  onChange,
  maxLength,
  placeholder,
  short = false,
}: {
  label: string;
  helper?: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
  placeholder?: string;
  short?: boolean;
}) {
  return (
    <div className="d2-field">
      <label className="d2-field-label">{label}</label>
      {helper && <p className="d2-field-helper">{helper}</p>}
      {short ? (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
          className="d2-input"
        />
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
          rows={3}
          className="d2-textarea"
        />
      )}
      <p className="d2-counter">
        {value.length} / {maxLength}
      </p>
    </div>
  );
}

/** Local thin wrapper so this view's call sites pass the Day1Brand shape. */
function deriveBrandName(day1: Day1Brand): string | null {
  return sharedDeriveBrandName(day1);
}

function buildVibePrompt({
  day1,
  audience,
  tone,
  colors,
  feelings,
}: {
  day1: Day1Brand;
  audience: AudienceDetail;
  tone: string[];
  colors: ColorPalette;
  feelings: string[];
}): string {
  const name = deriveBrandName(day1);
  const desc = day1.description || "this brand";
  const audPhrase = `${audience.ageRange} who care about ${audience.caresAbout}`;
  const subjectLine = name
    ? `A moodboard collage for a brand called "${name}".`
    : `A moodboard collage capturing the feeling of this brand.`;

  return `Generate an image with these instructions:

SUBJECT
${subjectLine} A clean, gridded brand moodboard — like a designer's inspiration board — made of several neatly aligned tiles on an airy cream background. The tiles mix: soft-focus PHOTO vignettes (a few small photos in a tidy grid), a strip or column of round COLOR-SWATCH dots in the brand palette, and a couple of small delicate LINE-ART accents (little botanical sprigs, simple icons, or symbols). Together they say what this brand FEELS like — the vibe, not the product.

BRAND CONTEXT
${desc}
Made for: ${audPhrase}.
Where they hang out: ${audience.spendsTimeAt}.

MOOD
Feels ${feelings.join(", ")}. Energy is ${tone.join(", ")}.

COLOR PALETTE (use these as the dominant colors — show them as a swatch strip AND tint the photos)
- Main: ${colors.main}
- Accent: ${colors.accent1}
- Accent: ${colors.accent2}

STYLE
Editorial brand moodboard — warm and premium-cute, calm and curated. Clean rounded-rectangle photo tiles with soft shadows, a neat set of round color-swatch dots, and delicate thin line-art botanical/icon accents. Lots of cream negative space. Modern and soft, not retro, not busy.

COMPOSITION
Square. A tidy, well-aligned grid of tiles on a cream ground — a block of 3–6 rectangular photo tiles arranged in an even grid, a row or column of round color-swatch dots, and one or two small line-art accents tucked into the whitespace. Generous even margins between tiles so it breathes. Cohesive palette ties every tile together. Soft light, slight grain.

DO NOT INCLUDE
No readable text, words, letters, numbers, captions, or watermarks. Simple pictorial icons and thin line-art doodles are welcome, but no written labels on them.

GOAL
The FEELING of the brand as a calm, curated moodboard of photos, swatches, and accents, not a literal product shot.`;
}
