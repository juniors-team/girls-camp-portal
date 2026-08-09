"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import { AdIdeaForm } from "@/components/ad-idea-form/AdIdeaForm";
import { StoryboardChain } from "@/components/storyboard-chain/StoryboardChain";
import { KeyframeUploader } from "@/components/keyframe-uploader/KeyframeUploader";
import type { ColorPalette } from "@/lib/day-2-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import {
  type AdIdea,
  type AdStoryboard,
  type PictureCount,
  PICTURE_COUNTS,
  DEFAULT_PICTURE_COUNT,
  MAX_PLAN_LEN,
  adIdeaComplete,
  storyboardReady,
  buildAdPlanPrompt,
  parseAdPlan,
  makeEmptyStoryboard,
  MAX_IMAGE_PROMPT_LEN,
} from "@/lib/day-6-types";
import {
  saveAdIdeaAction,
  saveAdPlanAction,
  submitDay6Action,
  editDay6Action,
  redoDay6Action,
} from "./actions";
import { saveKeyframeImageAction } from "../8/actions";
import "./day6.css";
import "@/components/prompt-builder/prompt-builder.css";

const CHATGPT_URL = "https://chat.openai.com/";

const RAYDA_INTRO =
  "Day 7. You built it — now make people feel it. Pick the idea, storyboard the ad, then make your pictures.";

type Props = {
  brandName: string;
  description: string | null;
  targetAudience: string | null;
  tagline: string | null;
  tone: string[];
  feelingWords: string[];
  colors: ColorPalette;
  logo2DUrl: string | null;
  vibeImageUrl: string | null;
  siteUrl: string | null;
  feelingChips: string[];
  actionChips: string[];
  initialIdea: AdIdea;
  initialPlan: string;
  initialStoryboard: AdStoryboard | null;
  initialThumbs: Record<string, string>;
  ctx: PromptContext;
  isLocked: boolean;
};

export function Day6View(props: Props) {
  const {
    brandName, description, targetAudience, tagline, tone, feelingWords,
    colors, logo2DUrl, vibeImageUrl, feelingChips, actionChips,
    initialIdea, initialPlan, initialStoryboard, initialThumbs, ctx, isLocked,
  } = props;

  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [idea, setIdea] = useState<AdIdea>(initialIdea);
  const [pictureCount, setPictureCount] = useState<PictureCount>(
    (initialStoryboard?.keyframes.length as PictureCount) ?? DEFAULT_PICTURE_COUNT
  );
  const [plan, setPlan] = useState<string>(initialPlan);
  const [storyboard, setStoryboard] = useState<AdStoryboard | null>(initialStoryboard);
  const [parseMissed, setParseMissed] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>(initialThumbs);

  const [savingIdea, startSaveIdea] = useTransition();
  const [savingPlan, startSavePlan] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [helperCopied, setHelperCopied] = useState(false);
  const [copiedFrame, setCopiedFrame] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const ideaMounted = useRef(false);
  const planMounted = useRef(false);

  const ideaDone = adIdeaComplete(idea);
  const sbReady = storyboardReady(storyboard);
  const submitReady = ideaDone && sbReady;
  const saving = savingIdea || savingPlan;

  // ── Debounced saves ──
  useEffect(() => {
    if (!ideaMounted.current) { ideaMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSaveIdea(async () => {
        const r = await saveAdIdeaAction({
          audience: idea.audience, feeling: idea.feeling,
          message: idea.message, action: idea.action,
          concept: idea.concept,
        });
        if ("error" in r) setError(r.error);
      });
    }, 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idea]);

  useEffect(() => {
    if (!planMounted.current) { planMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSavePlan(async () => {
        const r = await saveAdPlanAction({
          raw: plan,
          storyboard: storyboard ?? { keyframes: [], scenes: [] },
        });
        if ("error" in r) setError(r.error);
      });
    }, 600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, storyboard]);

  // ── AI plan ──
  const planPrompt = useMemo(
    () => buildAdPlanPrompt(ctx, idea, pictureCount),
    [ctx, idea, pictureCount]
  );

  async function copyPromptAndOpen() {
    setError(null);
    try {
      await navigator.clipboard.writeText(planPrompt);
      setHelperCopied(true);
      window.setTimeout(() => setHelperCopied(false), 3500);
    } catch { /* still open */ }
    window.open(CHATGPT_URL, "_blank", "noopener,noreferrer");
  }

  function buildStoryboardFromPlan() {
    setError(null);
    const parsed = parseAdPlan(plan);
    if (parsed) { setStoryboard(parsed); setParseMissed(false); }
    else { setStoryboard(makeEmptyStoryboard(pictureCount)); setParseMissed(true); }
  }

  // ── Frame pictures (one prompt per frame → ChatGPT → upload) ──
  function copyFramePromptAndOpen(keyframeId: string, prompt: string) {
    setError(null);
    void navigator.clipboard.writeText(prompt).catch(() => {});
    setCopiedFrame(keyframeId);
    window.setTimeout(() => setCopiedFrame((cur) => (cur === keyframeId ? null : cur)), 3500);
    window.open(CHATGPT_URL, "_blank", "noopener,noreferrer");
  }
  function handleKeyframeUpload(keyframeId: string, order: number) {
    return async (dataUrl: string) => {
      const r = await saveKeyframeImageAction({ keyframeId, order, dataUrl });
      if ("url" in r) setThumbs((prev) => ({ ...prev, [keyframeId]: r.url }));
      return r;
    };
  }
  function setFramePrompt(keyframeId: string, value: string) {
    if (!storyboard) return;
    setError(null);
    setStoryboard({
      ...storyboard,
      keyframes: storyboard.keyframes.map((k) =>
        k.id === keyframeId
          ? { ...k, imagePrompt: value.slice(0, MAX_IMAGE_PROMPT_LEN) }
          : k
      ),
    });
  }

  // ── Submit / edit / redo ──
  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const r = await submitDay6Action();
      if ("error" in r) { setError(r.error); return; }
      setShowCelebration(true);
    });
  }
  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const r = await editDay6Action();
      if ("error" in r) { setError(r.error); return; }
      router.refresh();
    });
  }
  function handleRedo() {
    if (!window.confirm("Start your ad over? Your idea, plan, and storyboard will be cleared. All your earlier work stays.")) return;
    setError(null);
    startRedo(async () => {
      const r = await redoDay6Action();
      if ("error" in r) { setError(r.error); return; }
      router.refresh();
    });
  }

  // ── Brand recap banner ──
  const recap = (
    <div className="d6-recap">
      {logo2DUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo2DUrl} alt="Your logo" className="d6-recap-logo" />
      )}
      <div className="d6-recap-id">
        <p className="d6-recap-name">{brandName}</p>
        {tagline?.trim() && <p className="d6-recap-tag">&ldquo;{tagline.trim()}&rdquo;</p>}
        {(description || targetAudience) && (
          <p className="d6-recap-sub">{description || `For ${targetAudience}`}</p>
        )}
      </div>
      <div className="d6-recap-colors">
        <span style={{ background: colors.main }} />
        <span style={{ background: colors.accent1 }} />
        <span style={{ background: colors.accent2 }} />
      </div>
      {vibeImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={vibeImageUrl} alt="Your vibe" className="d6-recap-vibe" />
      )}
    </div>
  );

  // ── Locked view ──
  if (isLocked) {
    return (
      <div className="d6-shell">
        {recap}
        {storyboard && (
          <section className="d6-block">
            <header className="d6-block-head">
              <span className="d6-block-n">✓</span>
              <h2 className="d6-block-title">Your storyboard</h2>
            </header>
            <div className="d6-block-body">
              <StoryboardChain storyboard={storyboard} disabled thumbs={thumbs} />
            </div>
          </section>
        )}
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>Day 7. Done. Your ad exists on paper — idea, storyboard, pictures. Tomorrow it moves.</span>
          <div className="pb-locked-actions">
            <button type="button" className="pb-edit-btn" onClick={handleEdit} disabled={pendingEdit || pendingRedo}>
              {pendingEdit ? "Opening…" : "✎ Edit"}
            </button>
            <button type="button" className="pb-redo-btn" onClick={handleRedo} disabled={pendingEdit || pendingRedo}>
              {pendingRedo ? "Clearing…" : "↺ Start over"}
            </button>
          </div>
        </div>
        {showCelebration && (
          <Celebration
            title="Day 7 done!"
            message="Idea, storyboard, pictures — your ad exists. Tomorrow it moves."
            ctaLabel="See your journey" ctaHref="/journey"
            onClose={() => { setShowCelebration(false); router.refresh(); }}
          />
        )}
      </div>
    );
  }

  // ── Flat, all-visible page ──
  return (
    <div className="d6-shell">
      {recap}

      {/* 1 · Ad idea */}
      <section className="d6-block">
        <header className="d6-block-head">
          <span className="d6-block-n">1</span>
          <h2 className="d6-block-title">Your ad idea</h2>
        </header>
        <div className="d6-block-body">
          <p className="d6-helper">
            An ad gets <strong>one person</strong> to feel <strong>one thing</strong>{" "}
            and do <strong>one thing</strong>. Four taps and you&apos;ve got it.
          </p>
          <AdIdeaForm
            idea={idea}
            feelingChoices={feelingChips}
            actionChoices={actionChips}
            onChange={(next) => { setError(null); setIdea(next); }}
          />
        </div>
      </section>

      {/* 2 · Build your storyboard */}
      <section className="d6-block">
        <header className="d6-block-head">
          <span className="d6-block-n">2</span>
          <h2 className="d6-block-title">Build your storyboard</h2>
        </header>
        <div className="d6-block-body">
          <p className="d6-helper">
            Copy this into ChatGPT. It turns your idea into <strong>frames</strong>{" "}
            and the <strong>movement</strong> between them — written for you. Paste
            the plan back, then tweak anything.
          </p>

          <div className="d6-count">
            <span className="d6-count-label">How many frames?</span>
            {PICTURE_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                className={`d6-count-btn${pictureCount === n ? " is-active" : ""}`}
                onClick={() => setPictureCount(n)}
              >
                {n} frames · {n - 1} scene{n - 1 === 1 ? "" : "s"}
              </button>
            ))}
          </div>

          <div className="d6-preview">
            <p className="d6-preview-eyebrow">Your ad-plan prompt · ready to copy</p>
            <pre className="d6-preview-body">{planPrompt}</pre>
          </div>
          <div className="d6-actions">
            <button type="button" className="v3-glossy" onClick={copyPromptAndOpen}>
              Copy &amp; open ChatGPT →
            </button>
            {helperCopied && <span className="d6-copied">✓ Copied. Paste it into ChatGPT.</span>}
          </div>

          <label className="d6-paste-label" htmlFor="d6-plan">
            Paste the whole plan ChatGPT gave you
          </label>
          <textarea
            id="d6-plan"
            className="d6-paste"
            value={plan}
            onChange={(e) => setPlan(e.target.value.slice(0, MAX_PLAN_LEN))}
            placeholder={"PICTURE 1 | ... | ...\nPICTURE 2 | ... | ...\nSCENE 1 | caption: ... | motion: ..."}
            rows={6}
          />
          <div className="d6-actions">
            <button
              type="button"
              className="v3-soft-btn"
              onClick={buildStoryboardFromPlan}
              disabled={plan.trim().length < 10}
            >
              {storyboard ? "Rebuild storyboard" : "Build my storyboard →"}
            </button>
            {parseMissed && (
              <span className="d6-copied">Couldn&apos;t read it — fill the frames in below.</span>
            )}
          </div>

          {storyboard && (
            <StoryboardChain
              storyboard={storyboard}
              thumbs={thumbs}
              onChange={(next) => { setError(null); setStoryboard(next); }}
            />
          )}
        </div>
      </section>

      {/* 3 · Make your pictures */}
      <section className="d6-block">
        <header className="d6-block-head">
          <span className="d6-block-n">3</span>
          <h2 className="d6-block-title">Make your pictures</h2>
        </header>
        <div className="d6-block-body">
          {storyboard ? (
            <>
              <p className="d6-helper">
                Make your frames one at a time. For each frame, tap the button to
                copy its picture prompt and open <strong>ChatGPT</strong> — paste
                it there to create the picture, then upload it below. (Optional now
                — you can also finish on Day 8.)
              </p>
              <div className="d6-frames">
                {storyboard.keyframes.map((kf, i) => (
                  <div key={kf.id} className="d6-frame">
                    <div className="d6-frame-head">
                      <span className="d6-frame-n">Frame {i + 1}</span>
                      <span className="d6-frame-title">{kf.title}</span>
                    </div>
                    <label className="d6-frame-label" htmlFor={`fp-${kf.id}`}>
                      Picture prompt
                    </label>
                    <textarea
                      id={`fp-${kf.id}`}
                      className="d6-frame-prompt"
                      value={kf.imagePrompt}
                      onChange={(e) => setFramePrompt(kf.id, e.target.value)}
                      placeholder="ChatGPT wrote this — edit it if you want."
                      rows={3}
                      maxLength={MAX_IMAGE_PROMPT_LEN}
                    />
                    <div className="d6-frame-actions">
                      <button
                        type="button"
                        className="v3-soft-btn"
                        onClick={() => copyFramePromptAndOpen(kf.id, kf.imagePrompt)}
                        disabled={!kf.imagePrompt.trim()}
                      >
                        Copy this frame &amp; open ChatGPT →
                      </button>
                      {copiedFrame === kf.id && (
                        <span className="d6-copied">✓ Copied. Paste it into ChatGPT.</span>
                      )}
                    </div>
                    <KeyframeUploader
                      label={`Upload Frame ${i + 1}`}
                      current={thumbs[kf.id] ?? null}
                      onUpload={handleKeyframeUpload(kf.id, i)}
                    />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="d6-soft-note">Build your storyboard above first — then you&apos;ll make a picture for each frame here.</p>
          )}
        </div>
      </section>

      {/* Submit */}
      <div className="d6-continue">
        <button type="button" className="v3-glossy" onClick={handleSubmit} disabled={!submitReady || submitting}>
          {submitting ? "Saving…" : "Submit Day 7 →"}
        </button>
        {!submitReady && (
          <p className="d6-continue-hint">
            {!ideaDone ? "Finish your ad idea (Step 1)." : "Build your storyboard (Step 2) to finish."}
          </p>
        )}
        {saving && <span className="d6-saving">Saving…</span>}
      </div>

      {error && <p className="d6-error" role="alert">{error}</p>}

      {showCelebration && (
        <Celebration
          title="Day 7 done!"
          message="Idea, storyboard, pictures — your ad exists. Tomorrow it moves."
          ctaLabel="See your journey" ctaHref="/journey"
          onClose={() => { setShowCelebration(false); router.refresh(); }}
        />
      )}
    </div>
  );
}
