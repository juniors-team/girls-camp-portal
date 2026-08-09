"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import { StoryboardChain } from "@/components/storyboard-chain/StoryboardChain";
import { KeyframeUploader } from "@/components/keyframe-uploader/KeyframeUploader";
import { AdVideoUploader } from "@/components/ad-video-uploader/AdVideoUploader";
import type { ColorPalette } from "@/lib/day-2-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import {
  type AdIdea,
  type AdStoryboard,
} from "@/lib/day-6-types";
import {
  scenePairs,
  allKeyframesUploaded,
  buildMagnificMotionPrompt,
  buildCapcutShotList,
  MAGNIFIC_URL,
  CAPCUT_URL,
  CAPCUT_LOGIN_URL,
} from "@/lib/day-7-types";
import {
  saveKeyframeImageAction,
  createAdVideoUploadUrlAction,
  recordAdVideoAction,
  uploadAdPosterAction,
  submitDay7Action,
  editDay7Action,
  redoDay7Action,
} from "./actions";
import "./day7.css";
import "@/components/prompt-builder/prompt-builder.css";

const RAYDA_INTRO =
  "Day 8. Stage 4 closes today. Make the pictures, make them move, join them. Fifteen seconds that make someone stop scrolling.";

const CHATGPT_URL = "https://chat.openai.com/";

type Props = {
  brandName: string;
  colors: ColorPalette;
  logo2DUrl: string | null;
  storyboard: AdStoryboard;
  idea: AdIdea;
  keyframeThumbs: Record<string, string>;
  videoUrl: string | null;
  posterUrl: string | null;
  ctx: PromptContext;
  isLocked: boolean;
};

export function Day7View({
  brandName,
  colors,
  logo2DUrl,
  storyboard,
  idea,
  keyframeThumbs,
  videoUrl,
  posterUrl,
  ctx,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [thumbs, setThumbs] = useState<Record<string, string>>(keyframeThumbs);
  const [clipsReady, setClipsReady] = useState(false);
  const [video, setVideo] = useState<string | null>(videoUrl);
  const [poster, setPoster] = useState<string | null>(posterUrl);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const uploadedSet = useMemo(() => new Set(Object.keys(thumbs)), [thumbs]);
  const allUploaded = allKeyframesUploaded(storyboard, uploadedSet);
  const pairs = useMemo(() => scenePairs(storyboard), [storyboard]);
  const capcutList = useMemo(
    () => buildCapcutShotList(storyboard, idea, ctx),
    [storyboard, idea, ctx]
  );

  function copyAndOpen(key: string, text: string, url: string) {
    setError(null);
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 3000);
      })
      .catch(() => {});
    window.open(url, "_blank", "noopener,noreferrer");
  }

  // ── Upload handlers ──
  function handleKeyframeUpload(keyframeId: string, order: number) {
    return async (dataUrl: string) => {
      const r = await saveKeyframeImageAction({ keyframeId, order, dataUrl });
      if ("url" in r) {
        setThumbs((prev) => ({ ...prev, [keyframeId]: r.url }));
      }
      return r;
    };
  }

  async function handleRecordVideo(path: string, ext: string) {
    const r = await recordAdVideoAction(path, ext);
    if ("url" in r) setVideo(r.url);
    return r;
  }

  async function handlePosterUpload(dataUrl: string) {
    const r = await uploadAdPosterAction(dataUrl);
    if ("url" in r) setPoster(r.url);
    return r;
  }

  // ── Submit / edit / redo ──
  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const r = await submitDay7Action();
      if ("error" in r) { setError(r.error); return; }
      setShowCelebration(true);
    });
  }

  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const r = await editDay7Action();
      if ("error" in r) { setError(r.error); return; }
      router.refresh();
    });
  }

  function handleRedo() {
    const ok = window.confirm(
      "Start the ad over? Your pictures, video, and poster will be cleared. Your idea and storyboard from Day 7 stay."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const r = await redoDay7Action();
      if ("error" in r) { setError(r.error); return; }
      router.refresh();
    });
  }

  const submitReady = Boolean(video || poster);

  return (
    <div className="d7-shell">
      {/* ───────────── BLOCK 1 · Storyboard recap ───────────── */}
      <section className="d7-block">
        <header className="d7-block-head">
          <span className="d7-block-n">1</span>
          <h2 className="d7-block-title">Your storyboard</h2>
        </header>
        <div className="d7-block-body">
          <div className="d7-reel-top">
            {logo2DUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo2DUrl} alt="Your logo" className="d7-reel-logo" />
            )}
            <div>
              <p className="d7-reel-eyebrow">{brandName}</p>
              <p className="d7-helper" style={{ margin: 0 }}>
                The plan you made yesterday. Today you bring it to life.
              </p>
            </div>
            <div className="d7-swatches">
              <span style={{ background: colors.main }} />
              <span style={{ background: colors.accent1 }} />
              <span style={{ background: colors.accent2 }} />
            </div>
          </div>
          <StoryboardChain storyboard={storyboard} disabled thumbs={thumbs} />
        </div>
      </section>

      {/* ───────────── BLOCK 2 · Make your pictures (Popcorn) ───────────── */}
      <section className="d7-block">
        <header className="d7-block-head">
          <span className="d7-block-n">2</span>
          <h2 className="d7-block-title">Make your pictures</h2>
        </header>
        <div className="d7-block-body">
          <p className="d7-helper">
            Make your pictures one at a time. For each one, tap the button to copy
            its picture prompt and open <strong>ChatGPT</strong> — paste it there to
            create the picture, then upload it into its slot below.
          </p>
          {storyboard.keyframes.map((kf, i) => {
            const key = `kf-${kf.id}`;
            return (
              <div key={kf.id} className="d7-kf">
                <div className="d7-kf-head">
                  <span className="d7-kf-n">Picture {i + 1}</span>
                  <span className="d7-kf-title">{kf.title}</span>
                </div>
                {kf.imagePrompt.trim() && (
                  <>
                    <div className="d7-preview">
                      <pre className="d7-preview-body">{kf.imagePrompt}</pre>
                    </div>
                    {!isLocked && (
                      <div className="d7-actions">
                        <button
                          type="button"
                          className="v3-soft-btn"
                          onClick={() => copyAndOpen(key, kf.imagePrompt, CHATGPT_URL)}
                        >
                          Copy this picture &amp; open ChatGPT →
                        </button>
                        {copiedKey === key && (
                          <span className="d7-copied">✓ Copied</span>
                        )}
                      </div>
                    )}
                  </>
                )}
                <KeyframeUploader
                  label={`Upload Picture ${i + 1}`}
                  current={thumbs[kf.id] ?? null}
                  disabled={isLocked}
                  onUpload={handleKeyframeUpload(kf.id, i)}
                />
              </div>
            );
          })}
          {!allUploaded && (
            <p className="d7-soft-note">
              Upload all {storyboard.keyframes.length} pictures to keep going.
            </p>
          )}
        </div>
      </section>

      {/* ───────────── BLOCK 3 · Make each scene move (Magnific) ───────────── */}
      {allUploaded && (
        <section className="d7-block">
          <header className="d7-block-head">
            <span className="d7-block-n">3</span>
            <h2 className="d7-block-title">Make each scene move</h2>
          </header>
          <div className="d7-block-body">
            <p className="d7-helper">
              In <strong>Magnific</strong>, each scene uses a{" "}
              <strong>start frame</strong> and an <strong>end frame</strong>. Upload
              the two pictures, paste the motion line, and it fills in the
              movement. The end of one scene is the start of the next — that&apos;s
              the flow.
            </p>
            {pairs.map((p) => {
              const startLabel = `Picture ${p.startIndex + 1}`;
              const endLabel = `Picture ${p.endIndex + 1}`;
              const motion = buildMagnificMotionPrompt(p.scene, startLabel, endLabel);
              const key = `sc-${p.scene.id}`;
              return (
                <div key={p.scene.id} className="d7-scene">
                  <p className="d7-scene-route">
                    <span className="d7-scene-n">Scene {p.sceneNo}</span>
                    start = {startLabel} → end = {endLabel}
                  </p>
                  <div className="d7-scene-thumbs">
                    {thumbs[p.startKeyframe.id] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbs[p.startKeyframe.id]} alt={startLabel} />
                    )}
                    <span className="d7-scene-arrow" aria-hidden>→</span>
                    {thumbs[p.endKeyframe.id] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbs[p.endKeyframe.id]} alt={endLabel} />
                    )}
                  </div>
                  {!isLocked && (
                    <>
                      <div className="d7-preview">
                        <pre className="d7-preview-body">{motion}</pre>
                      </div>
                      <div className="d7-actions">
                        <button
                          type="button"
                          className="v3-soft-btn"
                          onClick={() => copyAndOpen(key, motion, MAGNIFIC_URL)}
                        >
                          Copy &amp; open Magnific →
                        </button>
                        {copiedKey === key && <span className="d7-copied">✓ Copied</span>}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
            {!isLocked && (
              <label className="d7-attest">
                <input
                  type="checkbox"
                  checked={clipsReady}
                  onChange={(e) => setClipsReady(e.target.checked)}
                />
                I made a clip for each scene.
              </label>
            )}
          </div>
        </section>
      )}

      {/* ───────────── BLOCK 4 · Join them (CapCut) ───────────── */}
      {allUploaded && (clipsReady || isLocked) && (
        <section className="d7-block">
          <header className="d7-block-head">
            <span className="d7-block-n">4</span>
            <h2 className="d7-block-title">Join them in CapCut</h2>
          </header>
          <div className="d7-block-body">
            <p className="d7-helper">
              Bring your clips into <strong>CapCut</strong> and follow this shot
              list — clips in order, captions on top, music, and your end card.
            </p>
            <p className="d7-helper" style={{ marginTop: 0 }}>
              New to CapCut?{" "}
              <a
                href={CAPCUT_LOGIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="d7-link"
              >
                Log in to CapCut →
              </a>{" "}
              first, then come back and put your clips together.
            </p>
            <div className="d7-preview">
              <p className="d7-preview-eyebrow">Your CapCut shot list</p>
              <pre className="d7-preview-body">{capcutList}</pre>
            </div>
            {!isLocked && (
              <div className="d7-actions">
                <button
                  type="button"
                  className="v3-soft-btn"
                  onClick={() => copyAndOpen("capcut", capcutList, CAPCUT_URL)}
                >
                  Copy &amp; open CapCut →
                </button>
                {copiedKey === "capcut" && <span className="d7-copied">✓ Copied</span>}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ───────────── BLOCK 5 · Upload your ad ───────────── */}
      {allUploaded && (clipsReady || isLocked) && (
        <section className="d7-block">
          <header className="d7-block-head">
            <span className="d7-block-n">5</span>
            <h2 className="d7-block-title">Upload your ad</h2>
          </header>
          <div className="d7-block-body">
            <p className="d7-helper">
              This is it — your finished 15-second ad. Drop it in.
            </p>
            <AdVideoUploader
              videoUrl={video}
              posterUrl={poster}
              disabled={isLocked}
              onCreateVideoUploadUrl={createAdVideoUploadUrlAction}
              onRecordVideo={handleRecordVideo}
              onUploadPoster={handlePosterUpload}
            />
          </div>
        </section>
      )}

      {/* ───────────── Submit ───────────── */}
      {!isLocked && (
        <div className="d7-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Finish Stage 4 →"}
          </button>
          {!submitReady && (
            <p className="d7-continue-hint">
              Upload your video (or a poster) to finish.
            </p>
          )}
        </div>
      )}

      {/* ───────────── Locked banner ───────────── */}
      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Stage 4. Done. You made an ad — people can feel your brand now, not
            just see it. Next: the pitch.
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

      {error && <p className="d7-error" role="alert">{error}</p>}

      {showCelebration && (
        <Celebration
          title="Stage 4 complete."
          message="You made an ad. People can feel your brand now, not just see it. Next: the pitch."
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
