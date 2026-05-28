"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  completeDropAction,
  saveAgeAction,
  saveGirlPhotoAction,
} from "./actions";
import { CameraCapture } from "@/components/camera-capture";
import { CursorSparkles } from "@/components/cursor-sparkles/CursorSparkles";
import { GirlsCampLogo } from "@/components/girls-camp-logo/GirlsCampLogo";
import "./day0.css";

type Props = {
  founderName: string;
  founderId: number;
  squadName: string;
  slotLabel: string;
  squadLead?: string;
  squadLeadPhotoUrl?: string | null;
  initialPhotoUrl?: string | null;
  initialAge?: number | null;
};

type StepNum = 1 | 2 | 3;
type StepState = "done" | "now" | "locked";

const AGE_OPTIONS = [8, 9, 10, 11, 12, 13] as const;
type Age = (typeof AGE_OPTIONS)[number];

function isCampAge(n: number | null | undefined): n is Age {
  return typeof n === "number" && AGE_OPTIONS.includes(n as Age);
}

/**
 * The Drop — Day 0 Setup. Three steps before the journey unlocks:
 *   (1) take your founder photo  → Girl.photoUrl
 *   (2) pick your age 8-13       → Girl.age
 *   (3) meet your team           → no DB write, just UX
 *
 * Photo uploads to Supabase Storage (`girlsphotos` bucket) and stores a
 * public URL. Age writes via saveAgeAction. The squad lead's photo
 * (set by admin via /admin/periods/[id]/edit) drives the polaroid art
 * when set.
 */
export function DropView({
  founderName,
  founderId,
  squadName,
  slotLabel,
  squadLead = "Maya",
  squadLeadPhotoUrl = null,
  initialPhotoUrl = null,
  initialAge = null,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [savingPhoto, startPhotoSave] = useTransition();
  const [savingAge, startAgeSave] = useTransition();
  // Step 1 is "done" the moment we have a saved photo on the server.
  // Step 2 is "done" once she's picked a valid camp age.
  // Step 3 is "done" once she taps the "Said hi to both" CTA.
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [age, setAge] = useState<Age | null>(
    isCampAge(initialAge) ? (initialAge as Age) : null
  );
  const [ageError, setAgeError] = useState<string | null>(null);
  const [done, setDone] = useState<{ 1: boolean; 2: boolean; 3: boolean }>({
    1: Boolean(initialPhotoUrl),
    2: isCampAge(initialAge),
    3: false,
  });
  const [justFlashed, setJustFlashed] = useState<number | null>(null);

  function flashStep(n: StepNum) {
    setJustFlashed(n);
    window.setTimeout(() => setJustFlashed(null), 700);
  }

  function completeStep(n: StepNum) {
    if (done[n]) return;
    setDone((prev) => ({ ...prev, [n]: true }));
    flashStep(n);
  }

  async function handlePhotoCommit(dataUrl: string) {
    setPhotoError(null);
    await new Promise<void>((resolve) => {
      startPhotoSave(async () => {
        const result = await saveGirlPhotoAction(dataUrl);
        if ("error" in result) {
          setPhotoError(result.error);
        } else {
          setPhotoUrl(dataUrl);
          setDone((prev) => ({ ...prev, 1: true }));
          flashStep(1);
        }
        resolve();
      });
    });
  }

  function handleAgePick(n: Age) {
    if (savingAge) return;
    setAgeError(null);
    // Optimistic: highlight immediately, then persist.
    setAge(n);
    startAgeSave(async () => {
      const result = await saveAgeAction(n);
      if ("error" in result) {
        setAgeError(result.error);
        setAge(null);
        setDone((prev) => ({ ...prev, 2: false }));
        return;
      }
      setDone((prev) => ({ ...prev, 2: true }));
      flashStep(2);
    });
  }

  function stepState(n: StepNum): StepState {
    if (done[n]) return "done";
    if (n === 1) return "now";
    if (n === 2) return done[1] ? "now" : "locked";
    return done[2] ? "now" : "locked";
  }

  const allDone = done[1] && done[2] && done[3];
  const completedCount =
    (done[1] ? 1 : 0) + (done[2] ? 1 : 0) + (done[3] ? 1 : 0);
  const paddedId = String(founderId).padStart(3, "0");

  function finish() {
    if (!allDone || pending) return;
    startTransition(async () => {
      await completeDropAction();
      router.push("/dashboard");
    });
  }

  function rowClass(n: StepNum) {
    return `step-row ${justFlashed === n ? "just-completed" : ""}`;
  }

  return (
    <div className="day0-shell">
      <CursorSparkles />
      <div className="day0-frame">
        {/* Top bar (charcoal, inline styles since tracker.css isn't loaded yet) */}
        <div
          className="topbar"
          style={{
            background: "var(--charcoal)",
            color: "var(--cream)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 20px",
            borderBottom: "2px solid var(--charcoal)",
          }}
        >
          <div className="wordmark">
            <GirlsCampLogo color="var(--cream)" size="sm" tight />
          </div>
          <div
            className="id-pill"
            style={{
              background: "var(--cream)",
              color: "var(--charcoal)",
              border: "2px solid var(--charcoal)",
              borderRadius: 100,
              padding: "4px 12px",
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.06em",
              whiteSpace: "nowrap",
            }}
          >
            ID {paddedId} · {slotLabel} · {founderName}
          </div>
        </div>

        {/* HERO */}
        <div className="day0-hero">
          <div className="deco d1" />
          <div className="deco d2" />
          <div className="deco d3" />
          <div className="deco d4" />

          <div className="day0-hero-inner">
            <p className="day0-eyebrow">
              <span className="dot" />
              Day 1 · Setup · ID {paddedId} · Squad {squadName}
            </p>
            <h1 className="day0-title">
              The <i>Drop</i>
            </h1>
            <p className="day0-sub">
              Three quick things and you&apos;re a <b>founder</b>: your{" "}
              <b>photo</b>, your <b>age</b>, then meet your <b>team</b>.
            </p>
          </div>
        </div>

        {/* PROGRESS BAR */}
        <div className="day0-progress">
          <span className="label">
            <b>{completedCount} of 3</b> done
          </span>
          <div className="bar">
            {([1, 2, 3] as const).map((n) => {
              const s = stepState(n);
              return (
                <div
                  key={n}
                  className={`seg ${s === "done" ? "done" : s === "now" ? "now" : ""}`}
                />
              );
            })}
          </div>
        </div>

        {/* STEPS */}
        <div className="day0-steps">
          <div className="day0-ladder">
            {/* STEP 1 — Founder photo */}
            <div className={rowClass(1)} data-state={stepState(1)}>
              <div className="step-node">
                {stepState(1) === "done" ? "✓" : "1"}
              </div>
              <div className="step-card">
                <div className="step-head">
                  <div className="step-head-left">
                    <p className="step-tag">Step 1 · ~1 min</p>
                    <h3 className="step-title">
                      Take your founder <i>photo</i>
                    </h3>
                    <p className="step-sub">
                      Saves to your Squad {squadName} profile — kit, dashboard, pitch.
                    </p>
                  </div>
                  <span className="step-state">
                    {stepState(1) === "done"
                      ? "✓ Done"
                      : stepState(1) === "now"
                      ? "Now"
                      : "Locked"}
                  </span>
                </div>

                <div className="step-body">
                  <div className="photo-step-grid">
                    <div className="photo-capture-wrap">
                      <div className="photo-capture">
                        {photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photoUrl}
                            alt={`${founderName}'s founder photo`}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <div
                            aria-hidden
                            style={{
                              width: "100%",
                              height: "100%",
                              display: "grid",
                              placeItems: "center",
                              fontSize: 56,
                            }}
                          >
                            📷
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="photo-actions">
                      <p className="photo-prompt">
                        Big smile. <b>Tap the camera</b> when you&apos;re ready,
                        or upload a photo.
                      </p>
                      <CameraCapture
                        onCommit={handlePhotoCommit}
                        commitLabel={done[1] ? "Replace photo" : "Use this photo"}
                        isSaving={savingPhoto}
                      />
                      {photoError && (
                        <p
                          role="alert"
                          style={{
                            fontFamily: "var(--font-hand)",
                            fontSize: 14,
                            color: "var(--coral-dark)",
                            marginTop: 8,
                          }}
                        >
                          {photoError}
                        </p>
                      )}
                      <p className="photo-foot">
                        {done[1]
                          ? "Saved. You can retake any time."
                          : "Change it any day."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 2 — How old are you? (6 chip buttons, 8-13) */}
            <div className={rowClass(2)} data-state={stepState(2)}>
              <div className="step-node">
                {stepState(2) === "done" ? "✓" : "2"}
              </div>
              <div className="step-card">
                <div className="step-head">
                  <div className="step-head-left">
                    <p className="step-tag">Step 2 · 5 sec</p>
                    <h3 className="step-title">
                      How <i>old</i> are you?
                    </h3>
                    <p className="step-sub">
                      Tap your age. Rayda uses it to talk to you the right way.
                    </p>
                  </div>
                  <span className="step-state">
                    {stepState(2) === "done"
                      ? "✓ Done"
                      : stepState(2) === "now"
                      ? "Now"
                      : "Locked"}
                  </span>
                </div>

                <div className="step-body">
                  <div
                    className="age-chips"
                    role="radiogroup"
                    aria-label="Your age"
                  >
                    {AGE_OPTIONS.map((n) => {
                      const picked = age === n;
                      const disabled =
                        stepState(2) === "locked" || (savingAge && !picked);
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={picked}
                          disabled={disabled}
                          className={`age-chip${picked ? " is-picked" : ""}`}
                          onClick={() => handleAgePick(n)}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                  {ageError && (
                    <p
                      role="alert"
                      style={{
                        fontFamily: "var(--font-hand)",
                        fontSize: 14,
                        color: "var(--coral-dark)",
                        marginTop: 8,
                      }}
                    >
                      {ageError}
                    </p>
                  )}
                  {age && !ageError && (
                    <p
                      className="photo-foot"
                      style={{ marginTop: 10 }}
                    >
                      {savingAge ? "Saving…" : `Saved — you're ${age}.`}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* STEP 3 — Meet your team */}
            <div className={rowClass(3)} data-state={stepState(3)}>
              <div className="step-node">
                {stepState(3) === "done" ? "✓" : "3"}
              </div>
              <div className="step-card">
                <div className="step-head">
                  <div className="step-head-left">
                    <p className="step-tag">Step 3 · ~1 min</p>
                    <h3 className="step-title">
                      Meet your <i>team</i>
                    </h3>
                    <p className="step-sub">
                      Your squad lead in the room. And Rayda, your guide in here.
                    </p>
                  </div>
                  <span className="step-state">
                    {stepState(3) === "done"
                      ? "✓ Done"
                      : stepState(3) === "now"
                      ? "Now"
                      : "Locked"}
                  </span>
                </div>

                <div className="step-body">
                  <div className="team-grid">
                    {/* Squad lead card */}
                    <div className="team-card">
                      <div className="team-photo-wrap">
                        <span className="team-tape team-tape-tl">
                          SQUAD {squadName.toUpperCase()}
                        </span>
                        <div className="team-photo">
                          {squadLeadPhotoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={squadLeadPhotoUrl}
                              alt={`${squadLead}, your squad lead`}
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          ) : (
                            <div
                              aria-hidden
                              style={{
                                width: "100%",
                                height: "100%",
                                display: "grid",
                                placeItems: "center",
                                fontFamily: "var(--font-display)",
                                fontSize: 56,
                                fontStyle: "italic",
                                color: "var(--coral)",
                              }}
                            >
                              {squadLead[0]}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="team-info">
                        <p className="team-tag">Your squad lead</p>
                        <h4 className="team-name">{squadLead}.</h4>
                        <p className="team-blurb">
                          In the room with you for 9 days.{" "}
                          <i>Ask her anything.</i>
                        </p>
                      </div>
                    </div>

                    {/* Rayda card */}
                    <div className="team-card team-card-rayda">
                      <div className="team-photo-wrap">
                        <span className="team-tape team-tape-tl team-tape-coral">
                          YOUR GUIDE
                        </span>
                        <div className="team-photo team-photo-rayda">
                          <svg viewBox="0 0 80 80" aria-hidden>
                            <path
                              d="M 14 36 Q 14 14 40 14 Q 66 14 66 38 L 66 60 Q 60 56 56 60 L 24 60 Q 20 56 14 60 Z"
                              fill="#2A2422"
                              stroke="#2A2422"
                              strokeWidth="2"
                            />
                            <ellipse
                              cx="40"
                              cy="42"
                              rx="18"
                              ry="20"
                              fill="#F4C9A0"
                              stroke="#2A2422"
                              strokeWidth="2"
                            />
                            <circle cx="33" cy="42" r="1.8" fill="#2A2422" />
                            <circle cx="47" cy="42" r="1.8" fill="#2A2422" />
                            <path
                              d="M 33 50 Q 40 56 47 50"
                              fill="none"
                              stroke="#2A2422"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle cx="30" cy="48" r="2" fill="#ED5A8C" opacity="0.55" />
                            <circle cx="50" cy="48" r="2" fill="#ED5A8C" opacity="0.55" />
                          </svg>
                        </div>
                      </div>
                      <div className="team-info">
                        <p className="team-tag">Lives in the app</p>
                        <h4 className="team-name">Rayda.</h4>
                        <p className="team-blurb">
                          Pops up when stages shift.{" "}
                          <i>Tap her if you&apos;re stuck.</i>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div
                    className="btn-row"
                    style={{ marginTop: 18, justifyContent: "flex-end" }}
                  >
                    <button
                      type="button"
                      className="btn-pill primary"
                      onClick={() => completeStep(3)}
                      disabled={stepState(3) === "locked"}
                    >
                      {done[3] ? "✓ Said hi" : "Said hi to both →"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* FINISH ROW */}
        <div className="day0-finish">
          <p className="finish-text">
            {allDone ? (
              <>
                <i>Yalla</i> — let&apos;s see your mountain.
              </>
            ) : (
              <>
                Finish both to unlock your <b>founder journey</b>.
              </>
            )}
          </p>
          <button
            type="button"
            className="finish-cta"
            disabled={!allDone || pending}
            onClick={finish}
          >
            {pending ? "Loading..." : "See your journey"}
          </button>
        </div>
      </div>
    </div>
  );
}
