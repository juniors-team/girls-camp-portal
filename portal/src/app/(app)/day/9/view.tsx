"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import { PITCH_SLOTS, bulletFilled, filledBulletCount } from "@/lib/day-5-types";
import {
  PREP_GROUPS,
  PITCH_TARGET_SECONDS,
  formatClock,
  pitchPrepReady,
} from "@/lib/day-8-types";
import type { LaunchQuote } from "@/lib/day-9-types";
import {
  saveDemoChecklistAction,
  submitDay9Action,
  editDay9Action,
} from "./actions";
import "./day9.css";

// Tone A (Opener) — the finale. Lock the pitch, ready the booth, then launch.
const RAYDA_INTRO =
  "Launch Day, founder. Lock your pitch, get your booth ready — then walk in. You walk out a brand.";

type Props = {
  brandName: string;
  quote: LaunchQuote;
  bullets: string[];
  tagline: string;
  initialChecklist: string[];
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
  bullets,
  tagline,
  initialChecklist,
  isLaunched,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [checked, setChecked] = useState<string[]>(initialChecklist);
  const [launching, startLaunch] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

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
  const hasPitch = filledCount > 0;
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

      {/* ───────────── BLOCK 1 · Recap your pitch ───────────── */}
      <section className="d9-block">
        <header className="d9-block-head">
          <span className="d9-block-n">1</span>
          <h2 className="d9-block-title">Your pitch</h2>
        </header>
        <div className="d9-block-body">
          {hasPitch ? (
            <>
              <p className="d9-helper">
                The 5 bullets you wrote on Day 5. Read them, then close your eyes
                and try them from memory.
              </p>
              <div className="d9p-card">
                <div className="d9p-card-head">
                  <p className="d9p-card-brand">{brandName}</p>
                  {tagline.trim() && (
                    <p className="d9p-card-tagline">&ldquo;{tagline.trim()}&rdquo;</p>
                  )}
                </div>
                <ol className="d9p-bullets">
                  {PITCH_SLOTS.map((slot) => {
                    const value = (bullets[slot.key] ?? "").trim();
                    const filled = bulletFilled(value);
                    return (
                      <li key={slot.key} className={filled ? "" : "is-blank"}>
                        <span className="d9p-beat">{slot.label}</span>
                        <span className="d9p-beat-text">{value || "—"}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </>
          ) : (
            <div className="d9p-empty">
              <p className="d9-helper">
                You haven&apos;t written your pitch yet — that happens on Day 5.
                Pop back, write your 5 bullets, then come here to practice.
              </p>
              <Link href="/day/5" className="d9p-empty-link">
                Go to Day 5 → write my pitch
              </Link>
            </div>
          )}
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
