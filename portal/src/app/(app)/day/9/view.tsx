"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import {
  PITCH_SLOTS,
  MAX_BULLET_LEN,
  MAX_TAGLINE_LEN,
  buildPitchHelperPrompt,
  filledBulletCount,
} from "@/lib/day-5-types";
import {
  PREP_GROUPS,
  PITCH_TARGET_SECONDS,
  formatClock,
  pitchPrepReady,
} from "@/lib/day-8-types";
import type { LaunchQuote } from "@/lib/day-9-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import {
  savePitchBulletsAction,
  saveTaglineAction,
  saveDemoChecklistAction,
  submitDay9Action,
  editDay9Action,
} from "./actions";
import "./day9.css";

const CHATGPT_URL = "https://chat.openai.com/";

// Tone A (Opener) — the finale. Lock the pitch, ready the booth, then launch.
const RAYDA_INTRO =
  "Launch Day, founder. Lock your pitch, get your booth ready — then walk in. You walk out a brand.";

type Props = {
  brandName: string;
  quote: LaunchQuote;
  bullets: string[];
  tagline: string;
  initialChecklist: string[];
  ctx: PromptContext;
  isLaunched: boolean;
};

// ──────────────────────────────────────────────────────────────────
// Practice timer — a plain stopwatch against the 90-second target.
// ──────────────────────────────────────────────────────────────────
function PracticeTimer() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    tickRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [running]);

  const over = seconds > PITCH_TARGET_SECONDS;

  return (
    <div className={`d9p-timer${over ? " is-over" : ""}`}>
      <p className="d9p-timer-clock">{formatClock(seconds)}</p>
      <p className="d9p-timer-target">
        {over ? "Over 90s — trim a beat." : `Target · ${formatClock(PITCH_TARGET_SECONDS)}`}
      </p>
      <div className="d9p-timer-actions">
        <button
          type="button"
          className="d9p-timer-btn"
          onClick={() => setRunning((r) => !r)}
        >
          {running ? "❚❚ Pause" : seconds > 0 ? "▶ Resume" : "▶ Start"}
        </button>
        <button
          type="button"
          className="d9p-timer-btn d9p-timer-reset"
          onClick={() => {
            setRunning(false);
            setSeconds(0);
          }}
          disabled={seconds === 0 && !running}
        >
          ↺ Reset
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// Practice recorder — records in the browser so she can hear her own
// voice + tone, then play it back. PRACTICE-ONLY: nothing is uploaded
// or saved; the clip lives in memory and is gone on refresh.
// ──────────────────────────────────────────────────────────────────
type RecState = "idle" | "recording" | "recorded" | "denied";

function PracticeRecorder() {
  const [state, setState] = useState<RecState>("idle");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up the object URL + any live mic stream on unmount.
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [audioUrl]);

  async function start() {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setState("recorded");
      };
      recorderRef.current = rec;
      rec.start();
      setState("recording");
    } catch {
      setState("denied");
    }
  }

  function stop() {
    recorderRef.current?.stop();
  }

  return (
    <div className="d9p-rec">
      {state === "denied" ? (
        <p className="d9p-rec-note">
          No mic — that&apos;s OK. You can still practice out loud and time
          yourself. Allow the microphone if you&apos;d like to hear yourself
          back.
        </p>
      ) : (
        <>
          <div className="d9p-rec-actions">
            {state === "recording" ? (
              <button type="button" className="d9p-rec-btn is-recording" onClick={stop}>
                ■ Stop recording
              </button>
            ) : (
              <button type="button" className="d9p-rec-btn" onClick={start}>
                ● {state === "recorded" ? "Record again" : "Record my pitch"}
              </button>
            )}
            {state === "recording" && (
              <span className="d9p-rec-live">
                <span className="d9p-rec-dot" aria-hidden /> Recording…
              </span>
            )}
          </div>
          {state === "recorded" && audioUrl && (
            <div className="d9p-rec-playback">
              <p className="d9p-rec-label">Listen back — how&apos;s your tone?</p>
              <audio controls src={audioUrl} className="d9p-rec-audio" />
            </div>
          )}
          <p className="d9p-rec-note">
            Just for practice — this stays on your screen and isn&apos;t saved.
          </p>
        </>
      )}
    </div>
  );
}

export function Day9View({
  brandName,
  quote,
  bullets: initialBullets,
  tagline: initialTagline,
  initialChecklist,
  ctx,
  isLaunched,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [bullets, setBullets] = useState<string[]>(initialBullets);
  const [tagline, setTagline] = useState<string>(initialTagline);
  const [checked, setChecked] = useState<string[]>(initialChecklist);
  const [savingBullets, startSaveBullets] = useTransition();
  const [launching, startLaunch] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [helperCopied, setHelperCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  // ── Debounced pitch saves (skip first run — matches DB) ──
  const bulletsMounted = useRef(false);
  const taglineMounted = useRef(false);
  useEffect(() => {
    if (!bulletsMounted.current) { bulletsMounted.current = true; return; }
    if (isLaunched) return;
    const t = window.setTimeout(() => {
      startSaveBullets(async () => {
        const r = await savePitchBulletsAction(bullets);
        if ("error" in r) setError(r.error);
      });
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bullets]);
  useEffect(() => {
    if (!taglineMounted.current) { taglineMounted.current = true; return; }
    if (isLaunched) return;
    const t = window.setTimeout(() => {
      void saveTaglineAction(tagline);
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagline]);

  function setBullet(i: number, value: string) {
    if (isLaunched) return;
    setError(null);
    setBullets((prev) => {
      const next = [...prev];
      next[i] = value.slice(0, MAX_BULLET_LEN);
      return next;
    });
  }

  const helperPrompt = useMemo(() => buildPitchHelperPrompt(ctx), [ctx]);
  async function copyHelperAndOpen() {
    setError(null);
    try {
      await navigator.clipboard.writeText(helperPrompt);
      setHelperCopied(true);
      window.setTimeout(() => setHelperCopied(false), 3500);
    } catch { /* still open the tool */ }
    window.open(CHATGPT_URL, "_blank", "noopener,noreferrer");
  }

  // Skip the first save effect — initial state already matches the DB.
  const checklistMounted = useRef(false);
  useEffect(() => {
    if (!checklistMounted.current) {
      checklistMounted.current = true;
      return;
    }
    if (isLaunched) return;
    const t = window.setTimeout(() => {
      void saveDemoChecklistAction(checked).then((r) => {
        if ("error" in r) setError(r.error);
      });
    }, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  function toggle(key: string) {
    if (isLaunched) return;
    setError(null);
    setChecked((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function handleLaunch() {
    setError(null);
    startLaunch(async () => {
      const result = await submitDay9Action();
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
      const result = await editDay9Action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const filledCount = filledBulletCount(bullets);
  const submitReady = pitchPrepReady(checked);

  return (
    <div className="d9-shell">
      {/* ───────────── Inspiration quote ───────────── */}
      <section className="d9-quote">
        <span className="d9-quote-mark" aria-hidden>
          &ldquo;
        </span>
        <p className="d9-quote-text">{quote.quote}</p>
        <p className="d9-quote-author">— {quote.author}</p>
      </section>

      {/* ───────────── BLOCK 1 · Write your pitch ───────────── */}
      <section className="d9-block">
        <header className="d9-block-head">
          <span className="d9-block-n">1</span>
          <h2 className="d9-block-title">Write your pitch</h2>
        </header>
        <div className="d9-block-body">
          <p className="d9-helper">
            Your pitch is 5 short lines — what it is, who it&apos;s for, why it
            matters, what makes it yours, and the ask. Bullets, not a script:
            short enough to remember, real enough to mean it.
          </p>

          {!isLaunched && (
            <div className="d9p-write-helper">
              <p className="d9-helper">
                Stuck? This prompt already knows your whole brand. Copy it into
                ChatGPT for starter bullets — then rewrite them in <i>your</i>{" "}
                words. Don&apos;t paste it back as-is.
              </p>
              <div className="d9p-write-actions">
                <button type="button" className="v3-glossy" onClick={copyHelperAndOpen}>
                  Copy &amp; open ChatGPT →
                </button>
                {helperCopied && (
                  <span className="d9p-write-copied">✓ Copied. Paste it into ChatGPT.</span>
                )}
              </div>
            </div>
          )}

          <ol className="d9p-write">
            {PITCH_SLOTS.map((slot) => {
              const value = bullets[slot.key] ?? "";
              const filled = value.trim().length > 0;
              return (
                <li key={slot.key} className={`d9p-write-item${filled ? " is-filled" : ""}`}>
                  <span className="d9p-write-dot" aria-hidden>
                    {filled ? "✓" : slot.key + 1}
                  </span>
                  <div className="d9p-write-main">
                    <label className="d9p-write-label" htmlFor={`d9-bullet-${slot.key}`}>
                      {slot.label}
                    </label>
                    <p className="d9p-write-hint">{slot.helper}</p>
                    <textarea
                      id={`d9-bullet-${slot.key}`}
                      className="d9p-write-input"
                      value={value}
                      onChange={(e) => setBullet(slot.key, e.target.value)}
                      placeholder={slot.placeholder}
                      rows={2}
                      maxLength={MAX_BULLET_LEN}
                      disabled={isLaunched}
                    />
                    <span className="d9p-write-count">
                      {value.length}/{MAX_BULLET_LEN}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="d9p-write-tagline">
            <label className="d9p-write-label" htmlFor="d9-tagline">
              Your tagline <span className="d9p-write-optional">(optional)</span>
            </label>
            <p className="d9p-write-hint">
              Six words or fewer — the line on your poster.
            </p>
            <input
              id="d9-tagline"
              className="d9p-write-tagline-input"
              value={tagline}
              onChange={(e) => setTagline(e.target.value.slice(0, MAX_TAGLINE_LEN))}
              placeholder="Make something that's yours."
              maxLength={MAX_TAGLINE_LEN}
              disabled={isLaunched}
            />
          </div>

          <p className="d9p-write-meta">
            {filledCount} of 5 bullets written
            {savingBullets && " · Saving…"}
          </p>
        </div>
      </section>

      {/* ───────────── BLOCK 2 · Practice it ───────────── */}
      <section className="d9-block">
        <header className="d9-block-head">
          <span className="d9-block-n">2</span>
          <h2 className="d9-block-title">Say it out loud</h2>
        </header>
        <div className="d9-block-body">
          <p className="d9-helper">
            A pitch lives in your voice, not on paper. Time yourself against 90
            seconds, then record it and listen back — does it sound like you?
          </p>
          <div className="d9p-practice">
            <div className="d9p-practice-card">
              <p className="d9p-practice-label">Time it</p>
              <PracticeTimer />
            </div>
            <div className="d9p-practice-card">
              <p className="d9p-practice-label">Hear it</p>
              <PracticeRecorder />
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── BLOCK 3 · Demo-day prep ───────────── */}
      <section className="d9-block">
        <header className="d9-block-head">
          <span className="d9-block-n">3</span>
          <h2 className="d9-block-title">Ready for your booth</h2>
        </header>
        <div className="d9-block-body">
          <p className="d9-helper">
            Tick each one as it&apos;s true. Today you walk in a founder — this
            is your pre-flight check before you launch.
          </p>

          {PREP_GROUPS.map((group) => (
            <div key={group.title} className="d9p-prep-group">
              <p className="d9p-prep-group-title">{group.title}</p>
              <ul className="d9p-prep-list">
                {group.items.map((item) => {
                  const on = checked.includes(item.key);
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        className={`d9p-check${on ? " is-on" : ""}`}
                        onClick={() => toggle(item.key)}
                        disabled={isLaunched}
                        aria-pressed={on}
                      >
                        <span className="d9p-check-box" aria-hidden>
                          {on ? "✓" : ""}
                        </span>
                        <span className="d9p-check-main">
                          <span className="d9p-check-label">{item.label}</span>
                          <span className="d9p-check-hint">{item.hint}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────── BLOCK 4 · Your pitch deck (brand kit) ───────────── */}
      <section className="d9-block">
        <header className="d9-block-head">
          <span className="d9-block-n">4</span>
          <h2 className="d9-block-title">Your pitch deck</h2>
        </header>
        <div className="d9-block-body">
          <p className="d9-helper">
            Everything you built lives in one place — your logo, your story, your
            colors, your ad, your pitch. This is what you show the world today.
            Open it, scroll it, present it.
          </p>
          <Link href="/brand" className="d9-kit-cta">
            Open my brand kit →
          </Link>
        </div>
      </section>

      {/* ───────────── Launch ───────────── */}
      {!isLaunched ? (
        <div className="d9-launch">
          <p className="d9-launch-line">
            Ready, <span className="d9-launch-brand">{brandName}</span>?
          </p>
          <button
            type="button"
            className="d9-launch-btn"
            onClick={handleLaunch}
            disabled={!submitReady || launching}
          >
            {launching ? "Launching…" : "🚀 Launch me"}
          </button>
          {submitReady ? (
            <p className="d9-launch-hint">
              This closes your founder journey. You earned it.
            </p>
          ) : (
            <p className="d9-launch-hint">
              Check your 3 pitch boxes — know it, say it, time it — to launch.
            </p>
          )}
        </div>
      ) : (
        <div className="d9-launched">
          <p className="d9-launched-badge">✓ Launched</p>
          <p className="d9-launched-line">
            You did it, founder. Five stages, one brand — all yours.
          </p>
          <div className="d9-launched-actions">
            <Link href="/brand" className="d9-kit-cta">
              Open my brand kit →
            </Link>
            <button
              type="button"
              className="d9-edit-btn"
              onClick={handleEdit}
              disabled={pendingEdit}
            >
              {pendingEdit ? "Opening…" : "↺ Re-open"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="d9-error" role="alert">
          {error}
        </p>
      )}

      {showCelebration && (
        <Celebration
          title="You're a founder."
          message="Khalas — you made it. Five stages, one founder. Now go show them what you built."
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
