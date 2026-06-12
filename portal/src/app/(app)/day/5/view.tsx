"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import type { ColorPalette } from "@/lib/day-2-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import {
  PITCH_SLOTS,
  PITCH_THREE_QUESTIONS,
  MAX_BULLET_LEN,
  MAX_TAGLINE_LEN,
  buildPitchHelperPrompt,
  bulletFilled,
  filledBulletCount,
} from "@/lib/day-5-types";
import {
  savePitchBulletsAction,
  saveTaglineAction,
  saveFinalSiteUrlAction,
  submitDay5Action,
  editDay5Action,
  redoDay5Action,
} from "./actions";
import "./day5.css";
import "@/components/prompt-builder/prompt-builder.css";

const CHATGPT_URL = "https://chat.openai.com/";

// Tone A (Opener) — plants the pitch, names the stage weight.
const RAYDA_INTRO =
  "Day 5. You built the whole thing — now you learn to say it out loud. Five bullets. Ninety seconds. No script.";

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
  initialBullets: string[];
  initialTagline: string;
  ctx: PromptContext;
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
  initialBullets,
  initialTagline,
  ctx,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [bullets, setBullets] = useState<string[]>(initialBullets);
  const [tagline, setTagline] = useState<string>(initialTagline);
  const [finalUrl, setFinalUrl] = useState<string>(siteUrl ?? siteUrlDraft ?? "");

  const [savingBullets, startSaveBullets] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [helperCopied, setHelperCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  // Skip the first run of each save effect — initial state already matches DB.
  const bulletsMounted = useRef(false);
  const taglineMounted = useRef(false);
  const urlMounted = useRef(false);

  // ── Debounced saves ──
  useEffect(() => {
    if (!bulletsMounted.current) { bulletsMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSaveBullets(async () => {
        const result = await savePitchBulletsAction(bullets);
        if ("error" in result) setError(result.error);
      });
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bullets]);

  useEffect(() => {
    if (!taglineMounted.current) { taglineMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      void saveTaglineAction(tagline);
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagline]);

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

  function setBullet(i: number, value: string) {
    if (isLocked) return;
    setError(null);
    setBullets((prev) => {
      const next = [...prev];
      next[i] = value.slice(0, MAX_BULLET_LEN);
      return next;
    });
  }

  // ── Rayda's pitch helper (manual-paste ChatGPT prompt) ──
  const helperPrompt = useMemo(() => buildPitchHelperPrompt(ctx), [ctx]);

  async function copyHelperAndOpen() {
    setError(null);
    try {
      await navigator.clipboard.writeText(helperPrompt);
      setHelperCopied(true);
      window.setTimeout(() => setHelperCopied(false), 3500);
    } catch { /* fallthrough — still open the tool */ }
    window.open(CHATGPT_URL, "_blank", "noopener,noreferrer");
  }

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay5Action();
      if ("error" in result) { setError(result.error); return; }
      setShowCelebration(true);
    });
  }

  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const result = await editDay5Action();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Start your pitch over? Your 5 bullets and tagline will be cleared. Your site link and all earlier work stays."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay5Action();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }

  const filledCount = filledBulletCount(bullets);
  const submitReady = filledCount >= 3;
  const liveUrl = (finalUrl || siteUrl || siteUrlDraft || "").trim();

  return (
    <div className="d5-shell">
      {/* ───────────── BLOCK 1 · Founder highlight reel ───────────── */}
      <section className="d5-block">
        <header className="d5-block-head">
          <span className="d5-block-n">1</span>
          <h2 className="d5-block-title">Your founder highlight reel</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            Everything you&apos;ve built so far, on one card. This is what
            you&apos;re about to pitch — read it before you write a word.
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
                {tagline.trim() && (
                  <p className="d5-reel-tagline">&ldquo;{tagline.trim()}&rdquo;</p>
                )}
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

            {/* Live site — read-only from Day 4 (screenshot + URL). */}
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
                    ? "No screenshot saved yet — add one on Day 4."
                    : "Finish Day 4 to put your site live — your screenshot shows up here."}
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

      {/* ───────────── BLOCK 2 · What a pitch is ───────────── */}
      <section className="d5-block">
        <header className="d5-block-head">
          <span className="d5-block-n">2</span>
          <h2 className="d5-block-title">What a pitch is</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            A pitch is <strong>90 seconds, max</strong>. You don&apos;t memorize
            a script — you <i>know your story</i>. Every good pitch answers three
            questions:
          </p>
          <div className="d5-q-grid">
            {PITCH_THREE_QUESTIONS.map((item, i) => (
              <div key={i} className="d5-q-card">
                <span className="d5-q-n">{i + 1}</span>
                <p className="d5-q-q">{item.q}</p>
                <p className="d5-q-helper">{item.helper}</p>
              </div>
            ))}
          </div>
          <p className="d5-rule">
            <strong>Bullets, not a script.</strong> If you write paragraphs,
            you&apos;ll freeze. Five bullets you remember — the words you find in
            the room.
          </p>
        </div>
      </section>

      {/* ───────────── BLOCK 3 · Rayda's pitch helper (optional) ───────────── */}
      {!isLocked && (
        <section className="d5-block">
          <header className="d5-block-head">
            <span className="d5-block-n">3</span>
            <h2 className="d5-block-title">Stuck? Let&apos;s draft it together</h2>
          </header>
          <div className="d5-block-body">
            <p className="d5-helper">
              Optional. This prompt already knows your whole brand. Copy it into
              ChatGPT and it&apos;ll hand you back 5 starter bullets — then you
              rewrite them in <i>your</i> words below. Don&apos;t paste it back
              as-is. Make it sound like you.
            </p>
            <div className="d5-preview">
              <p className="d5-preview-eyebrow">Your pitch helper · ready to copy</p>
              <pre className="d5-preview-body">{helperPrompt}</pre>
            </div>
            <div className="d5-actions">
              <button type="button" className="v3-glossy" onClick={copyHelperAndOpen}>
                Copy &amp; open ChatGPT →
              </button>
              {helperCopied && (
                <span className="d5-copied">✓ Copied. Paste it into ChatGPT.</span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ───────────── BLOCK 4 · Your 5 bullets + tagline ───────────── */}
      <section className="d5-block">
        <header className="d5-block-head">
          <span className="d5-block-n">4</span>
          <h2 className="d5-block-title">Your pitch — 5 bullets</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            One line each. Short enough to remember, real enough to mean it.
          </p>

          <ol className="d5-bullets">
            {PITCH_SLOTS.map((slot) => {
              const value = bullets[slot.key] ?? "";
              const filled = bulletFilled(value);
              return (
                <li key={slot.key} className={`d5-bullet${filled ? " is-filled" : ""}`}>
                  <span className="d5-bullet-dot" aria-hidden>{filled ? "✓" : slot.key + 1}</span>
                  <div className="d5-bullet-main">
                    <label className="d5-bullet-label" htmlFor={`bullet-${slot.key}`}>
                      {slot.label}
                    </label>
                    <p className="d5-bullet-help">{slot.helper}</p>
                    <textarea
                      id={`bullet-${slot.key}`}
                      className="d5-bullet-input"
                      value={value}
                      onChange={(e) => setBullet(slot.key, e.target.value)}
                      placeholder={slot.placeholder}
                      rows={2}
                      maxLength={MAX_BULLET_LEN}
                      disabled={isLocked}
                    />
                    <span className="d5-bullet-count">
                      {value.length}/{MAX_BULLET_LEN}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="d5-tagline">
            <label className="d5-bullet-label" htmlFor="tagline">
              Your tagline <span className="d5-optional">(optional)</span>
            </label>
            <p className="d5-bullet-help">
              Six words or fewer. The line on your poster, the thing they
              remember.
            </p>
            <input
              id="tagline"
              className="d5-tagline-input"
              value={tagline}
              onChange={(e) => setTagline(e.target.value.slice(0, MAX_TAGLINE_LEN))}
              placeholder="Make something that's yours."
              maxLength={MAX_TAGLINE_LEN}
              disabled={isLocked}
            />
          </div>

          <p className="d5-block-meta">
            {filledCount} of 5 bullets written
            {savingBullets && " · Saving…"}
            {filledCount < 3 && !isLocked && (
              <span className="d5-needed"> · {3 - filledCount} more to submit</span>
            )}
          </p>
        </div>
      </section>

      {/* ───────────── BLOCK 5 · Lock your live site (light polish) ───────────── */}
      <section className="d5-block">
        <header className="d5-block-head">
          <span className="d5-block-n">5</span>
          <h2 className="d5-block-title">Lock your live link</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            This is the official link you&apos;ll share on Demo Day. It&apos;s
            filled in from the site you published on Day 4 — confirm it, or paste
            a newer one if you re-published.
          </p>
          <input
            className="d5-url-input"
            value={finalUrl}
            onChange={(e) => setFinalUrl(e.target.value)}
            placeholder="https://your-site.replit.app"
            inputMode="url"
            spellCheck={false}
            disabled={isLocked}
          />
          {!day4Done && (
            <p className="d5-soft-note">
              You haven&apos;t finished Day 4 yet — that&apos;s where your site
              goes live. You can still draft your pitch now and come back to lock
              the link.
            </p>
          )}
        </div>
      </section>

      {/* ───────────── BLOCK 6 · The Pitch (First Pass) spread ───────────── */}
      <section className="d5-block d5-spread-block">
        <header className="d5-block-head">
          <span className="d5-block-n">6</span>
          <h2 className="d5-block-title">The Pitch — first pass</h2>
        </header>
        <div className="d5-block-body">
          <p className="d5-helper">
            Your brand-book spread. This is what goes on the page: your 5
            bullets, your site, your link.
          </p>
          <div className="d5-spread">
            <div className="d5-spread-head">
              <p className="d5-spread-brand">{brandName}</p>
              {tagline.trim() && (
                <p className="d5-spread-tagline">&ldquo;{tagline.trim()}&rdquo;</p>
              )}
            </div>
            <ol className="d5-spread-bullets">
              {PITCH_SLOTS.map((slot) => {
                const value = (bullets[slot.key] ?? "").trim();
                return (
                  <li key={slot.key} className={value ? "" : "is-blank"}>
                    <span className="d5-spread-beat">{slot.label}</span>
                    <span className="d5-spread-text">
                      {value || "…"}
                    </span>
                  </li>
                );
              })}
            </ol>
            {siteScreenshotUrl && (
              <div className="d5-spread-site">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={siteScreenshotUrl} alt="Your website" />
              </div>
            )}
            {liveUrl && <p className="d5-spread-url">{liveUrl}</p>}
          </div>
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
            {submitting ? "Saving…" : "Submit Day 5 →"}
          </button>
          {!submitReady && (
            <p className="d5-continue-hint">
              Write at least {3 - filledCount} more bullet
              {3 - filledCount === 1 ? "" : "s"} to lock your pitch.
            </p>
          )}
        </div>
      )}

      {/* ───────────── Locked banner ───────────── */}
      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Day 5. Done. Your pitch has its first pass — and Stage 3 is behind
            you. Tomorrow you start telling the world.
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
        <p className="d5-error" role="alert">{error}</p>
      )}

      {showCelebration && (
        <Celebration
          title="Stage 3 — done."
          message="You built your brand, put it online, and you can pitch it in 90 seconds. Tomorrow we start telling the world."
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
