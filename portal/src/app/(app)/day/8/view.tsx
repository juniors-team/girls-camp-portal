"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import {
  defaultUsername,
  MAX_IG_USERNAME_LEN,
  MAX_IG_CAPTION_LEN,
  SUGGESTED_HASHTAGS,
} from "@/lib/day-8-types";
import {
  saveIgProfileAction,
  saveIgCaptionAction,
  submitDay8Action,
  editDay8Action,
  redoDay8Action,
} from "./actions";
import "./girlstagram.css";
import "@/components/prompt-builder/prompt-builder.css";

const RAYDA_INTRO =
  "Day 8. Every brand needs a social media moment. Today you’re creating your first Girlstagram post — carousel, caption, hashtags, the whole thing.";

type Props = {
  brandName: string;
  logo2DUrl: string | null;
  carouselImages: string[];
  initialUsername: string | null;
  initialCaption: string | null;
  likeCount: number;
  isLocked: boolean;
};

/* ── SVG icons (Instagram-style outlines) ── */

function HeartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
function CommentIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}
function BookmarkIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function formatCaption(text: string) {
  if (!text) return null;
  return text.split(/(#\w+)/g).map((part, i) =>
    part.startsWith("#") ? (
      <span key={i} className="ig-hashtag-text">{part}</span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function Day8View({
  brandName,
  logo2DUrl,
  carouselImages,
  initialUsername,
  initialCaption,
  likeCount,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [username, setUsername] = useState(
    initialUsername || defaultUsername(brandName)
  );
  const [caption, setCaption] = useState(initialCaption || "");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const [savingUsername, startSaveUsername] = useTransition();
  const [savingCaption, startSaveCaption] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const usernameMounted = useRef(false);
  const captionMounted = useRef(false);

  // ── Debounced auto-save ──
  useEffect(() => {
    if (!usernameMounted.current) {
      usernameMounted.current = true;
      // Derived default that isn't in the DB yet — save it now
      if (!initialUsername && username) {
        startSaveUsername(async () => {
          const r = await saveIgProfileAction(username);
          if ("error" in r) setError(r.error);
        });
      }
      return;
    }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSaveUsername(async () => {
        const r = await saveIgProfileAction(username);
        if ("error" in r) setError(r.error);
      });
    }, 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  useEffect(() => {
    if (!captionMounted.current) {
      captionMounted.current = true;
      return;
    }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSaveCaption(async () => {
        const r = await saveIgCaptionAction(caption);
        if ("error" in r) setError(r.error);
      });
    }, 600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caption]);

  // ── Carousel touch ──
  function handleTouchStart(e: React.TouchEvent) {
    setTouchX(e.touches[0].clientX);
  }
  function handleTouchEnd(e: React.TouchEvent) {
    if (touchX === null) return;
    const diff = touchX - e.changedTouches[0].clientX;
    if (diff > 50 && currentSlide < carouselImages.length - 1) {
      setCurrentSlide((s) => s + 1);
    } else if (diff < -50 && currentSlide > 0) {
      setCurrentSlide((s) => s - 1);
    }
    setTouchX(null);
  }

  // ── Hashtag chip insertion ──
  function insertHashtag(tag: string) {
    if (caption.includes(tag)) return;
    setCaption((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${tag}` : tag;
    });
  }

  // ── Submit / edit / redo ──
  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const r = await submitDay8Action();
      if ("error" in r) {
        setError(r.error);
        return;
      }
      setShowCelebration(true);
    });
  }

  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const r = await editDay8Action();
      if ("error" in r) {
        setError(r.error);
        return;
      }
      router.refresh();
    });
  }

  function handleRedo() {
    if (
      !window.confirm(
        "Start your Girlstagram over? Your username and caption will be cleared. Your pictures from Day 7 stay."
      )
    )
      return;
    setError(null);
    startRedo(async () => {
      const r = await redoDay8Action();
      if ("error" in r) {
        setError(r.error);
        return;
      }
      router.refresh();
    });
  }

  const submitReady =
    username.trim().length >= 1 && caption.trim().length >= 1;
  const saving = savingUsername || savingCaption;
  const displayUser = username.trim() || "yourbrand";

  const brandTag = `#${(brandName || "mybrand").replace(/[^a-zA-Z0-9]/g, "")}`;
  const allTags = [brandTag, ...SUGGESTED_HASHTAGS];

  return (
    <div className="ig-shell">
      {/* ───────────── BLOCK 1 · Profile setup ───────────── */}
      <section className="ig-block">
        <header className="ig-block-head">
          <span className="ig-block-n">1</span>
          <h2 className="ig-block-title">Set up your Girlstagram</h2>
        </header>
        <div className="ig-block-body">
          <p className="ig-helper">
            Every brand needs a social media presence. Pick your username and see
            your logo as your profile picture.
          </p>
          <div className="ig-profile-setup">
            {logo2DUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo2DUrl} alt="Your logo" className="ig-setup-avatar" />
            ) : (
              <div className="ig-setup-avatar-placeholder">
                {displayUser.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="ig-setup-fields">
              <label className="ig-setup-label" htmlFor="ig-username">
                Username
              </label>
              <div className="ig-username-wrap">
                <span className="ig-at">@</span>
                <input
                  id="ig-username"
                  type="text"
                  className="ig-username-input"
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9._]/g, "")
                        .slice(0, MAX_IG_USERNAME_LEN)
                    )
                  }
                  placeholder="yourbrand"
                  disabled={isLocked}
                  maxLength={MAX_IG_USERNAME_LEN}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── BLOCK 2 · Caption ───────────── */}
      <section className="ig-block">
        <header className="ig-block-head">
          <span className="ig-block-n">2</span>
          <h2 className="ig-block-title">Write your caption</h2>
        </header>
        <div className="ig-block-body">
          <p className="ig-helper">
            Write something that makes people want to follow your brand. Add
            hashtags so more people discover you.
          </p>
          <textarea
            className="ig-caption-input"
            value={caption}
            onChange={(e) =>
              setCaption(e.target.value.slice(0, MAX_IG_CAPTION_LEN))
            }
            placeholder="Launch day is here! We made something special just for you..."
            rows={4}
            disabled={isLocked}
            maxLength={MAX_IG_CAPTION_LEN}
          />
          {!isLocked && (
            <div className="ig-hashtag-chips">
              <p className="ig-chips-label">Tap to add:</p>
              <div className="ig-chips-row">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`ig-chip${caption.includes(tag) ? " is-used" : ""}`}
                    onClick={() => insertHashtag(tag)}
                    disabled={caption.includes(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ───────────── BLOCK 3 · The Girlstagram post ───────────── */}
      <section className="ig-block">
        <header className="ig-block-head">
          <span className="ig-block-n">3</span>
          <h2 className="ig-block-title">Your Girlstagram post</h2>
        </header>
        <div className="ig-block-body">
          <p className="ig-helper">
            This is how your post looks. {carouselImages.length > 1 ? "Swipe through your pictures." : ""}
          </p>

          <div className="ig-mockup">
            {/* App header bar */}
            <div className="ig-app-bar">
              <span className="ig-app-logo">Girlstagram</span>
            </div>

            {/* Post header */}
            <div className="ig-post-header">
              {logo2DUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logo2DUrl}
                  alt=""
                  className="ig-post-avatar"
                />
              ) : (
                <div className="ig-post-avatar-placeholder">
                  {displayUser.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="ig-post-username">{displayUser}</span>
              <span className="ig-post-menu">•••</span>
            </div>

            {/* Carousel */}
            <div
              className="ig-carousel"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {carouselImages.length > 0 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={carouselImages[currentSlide]}
                    alt={`Slide ${currentSlide + 1}`}
                    className="ig-carousel-img"
                  />
                  {carouselImages.length > 1 && (
                    <>
                      {currentSlide > 0 && (
                        <button
                          className="ig-carousel-btn ig-carousel-prev"
                          onClick={() => setCurrentSlide((s) => s - 1)}
                          aria-label="Previous"
                        >
                          ‹
                        </button>
                      )}
                      {currentSlide < carouselImages.length - 1 && (
                        <button
                          className="ig-carousel-btn ig-carousel-next"
                          onClick={() => setCurrentSlide((s) => s + 1)}
                          aria-label="Next"
                        >
                          ›
                        </button>
                      )}
                      <span className="ig-carousel-counter">
                        {currentSlide + 1}/{carouselImages.length}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <div className="ig-carousel-empty">
                  <p>Your pictures from Day 7 will appear here</p>
                </div>
              )}
            </div>

            {/* Carousel dots (outside the image area) */}
            {carouselImages.length > 1 && (
              <div className="ig-carousel-dots">
                {carouselImages.map((_, i) => (
                  <span
                    key={i}
                    className={`ig-dot${i === currentSlide ? " is-active" : ""}`}
                  />
                ))}
              </div>
            )}

            {/* Action icons */}
            <div className="ig-post-actions">
              <div className="ig-post-actions-left">
                <HeartIcon />
                <CommentIcon />
                <ShareIcon />
              </div>
              <BookmarkIcon />
            </div>

            {/* Likes */}
            <div className="ig-post-likes">
              {likeCount.toLocaleString()} likes
            </div>

            {/* Caption */}
            <div className="ig-post-caption">
              <span className="ig-post-caption-user">{displayUser}</span>{" "}
              {formatCaption(caption) || (
                <span className="ig-post-caption-empty">
                  Your caption will appear here...
                </span>
              )}
            </div>

            {/* Timestamp */}
            <div className="ig-post-time">2 minutes ago</div>
          </div>
        </div>
      </section>

      {/* ───────────── Submit ───────────── */}
      {!isLocked && (
        <div className="ig-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Posting…" : "Post it →"}
          </button>
          {!submitReady && (
            <p className="ig-continue-hint">
              {!username.trim()
                ? "Pick your username first."
                : "Write your caption to finish."}
            </p>
          )}
          {saving && <span className="ig-saving">Saving…</span>}
        </div>
      )}

      {/* ───────────── Locked ───────────── */}
      {isLocked && (
        <div
          className="pb-locked-banner"
          style={{ position: "relative", zIndex: 5 }}
        >
          <span>
            Posted. Your brand has a social media presence now. Next: the pitch.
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
        <p className="ig-error" role="alert">
          {error}
        </p>
      )}

      {showCelebration && (
        <Celebration
          title="Posted!"
          message="Your brand has a social media presence. People can see what you’re building. Next: the pitch."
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
