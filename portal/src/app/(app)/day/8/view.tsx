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
import {
  saveDemoChecklistAction,
  submitDay8Action,
  editDay8Action,
} from "./actions";
import "./day8.css";
import "@/components/prompt-builder/prompt-builder.css";

// Tone A (Opener) — plants the day: nothing new to make, everything to lock.
const RAYDA_INTRO =
  "Day 8. Your pitch is written — today you make it yours. Say it out loud, time it, then get your booth ready for tomorrow.";

type Props = {
  brandName: string;
  bullets: string[];
  tagline: string;
  initialChecklist: string[];
  isLocked: boolean;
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
    <div className={`d8-timer${over ? " is-over" : ""}`}>
      <p className="d8-timer-clock">{formatClock(seconds)}</p>
      <p className="d8-timer-target">
        {over ? "Over 90s — trim a beat." : `Target · ${formatClock(PITCH_TARGET_SECONDS)}`}
      </p>
      <div className="d8-timer-actions">
        <button
          type="button"
          className="d8-timer-btn"
          onClick={() => setRunning((r) => !r)}
        >
          {running ? "❚❚ Pause" : seconds > 0 ? "▶ Resume" : "▶ Start"}
        </button>
        <button
          type="button"
          className="d8-timer-btn d8-timer-reset"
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
    <div className="d8-rec">
      {state === "denied" ? (
        <p className="d8-rec-note">
          No mic — that&apos;s OK. You can still practice out loud and time
          yourself. Allow the microphone if you&apos;d like to hear yourself
          back.
        </p>
      ) : (
        <>
          <div className="d8-rec-actions">
            {state === "recording" ? (
              <button type="button" className="d8-rec-btn is-recording" onClick={stop}>
                ■ Stop recording
              </button>
            ) : (
              <button type="button" className="d8-rec-btn" onClick={start}>
                ● {state === "recorded" ? "Record again" : "Record my pitch"}
              </button>
            )}
            {state === "recording" && (
              <span className="d8-rec-live">
                <span className="d8-rec-dot" aria-hidden /> Recording…
              </span>
            )}
          </div>
          {state === "recorded" && audioUrl && (
            <div className="d8-rec-playback">
              <p className="d8-rec-label">Listen back — how&apos;s your tone?</p>
              <audio controls src={audioUrl} className="d8-rec-audio" />
            </div>
          )}
          <p className="d8-rec-note">
            Just for practice — this stays on your screen and isn&apos;t saved.
          </p>
        </>
      )}
    </div>
  );
}

export function Day8View({
  brandName,
  bullets,
  tagline,
  initialChecklist,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  const [checked, setChecked] = useState<string[]>(initialChecklist);
  const [submitting, startSubmit] = useTransition();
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
    if (isLocked) return;
    const t = window.setTimeout(() => {
      void saveDemoChecklistAction(checked).then((r) => {
        if ("error" in r) setError(r.error);
      });
    }, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  function toggle(key: string) {
    if (isLocked) return;
    setError(null);
    setChecked((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay8Action();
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
      const result = await editDay8Action();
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
    <div className="d8-shell">
      {/* ───────────── BLOCK 1 · Recap your pitch ───────────── */}
      <section className="d8-block">
        <header className="d8-block-head">
          <span className="d8-block-n">1</span>
          <h2 className="d8-block-title">Your pitch</h2>
        </header>
        <div className="d8-block-body">
          {hasPitch ? (
            <>
              <p className="d8-helper">
                The 5 bullets you wrote on Day 5. Read them, then close your eyes
                and try them from memory.
              </p>
              <div className="d8-card">
                <div className="d8-card-head">
                  <p className="d8-card-brand">{brandName}</p>
                  {tagline.trim() && (
                    <p className="d8-card-tagline">&ldquo;{tagline.trim()}&rdquo;</p>
                  )}
                </div>
                <ol className="d8-bullets">
                  {PITCH_SLOTS.map((slot) => {
                    const value = (bullets[slot.key] ?? "").trim();
                    const filled = bulletFilled(value);
                    return (
                      <li key={slot.key} className={filled ? "" : "is-blank"}>
                        <span className="d8-beat">{slot.label}</span>
                        <span className="d8-beat-text">{value || "—"}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </>
          ) : (
            <div className="d8-empty">
              <p className="d8-helper">
                You haven&apos;t written your pitch yet — that happens on Day 5.
                Pop back, write your 5 bullets, then come here to practice.
              </p>
              <Link href="/day/5" className="d8-empty-link">
                Go to Day 5 → write my pitch
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ───────────── BLOCK 2 · Practice it ───────────── */}
      <section className="d8-block">
        <header className="d8-block-head">
          <span className="d8-block-n">2</span>
          <h2 className="d8-block-title">Say it out loud</h2>
        </header>
        <div className="d8-block-body">
          <p className="d8-helper">
            A pitch lives in your voice, not on paper. Time yourself against 90
            seconds, then record it and listen back — does it sound like you?
          </p>
          <div className="d8-practice">
            <div className="d8-practice-card">
              <p className="d8-practice-label">Time it</p>
              <PracticeTimer />
            </div>
            <div className="d8-practice-card">
              <p className="d8-practice-label">Hear it</p>
              <PracticeRecorder />
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── BLOCK 3 · Demo-day prep ───────────── */}
      <section className="d8-block">
        <header className="d8-block-head">
          <span className="d8-block-n">3</span>
          <h2 className="d8-block-title">Ready for Demo Day</h2>
        </header>
        <div className="d8-block-body">
          <p className="d8-helper">
            Tick each one as it&apos;s true. Tomorrow you walk in a founder — this
            is your pre-flight check.
          </p>

          {PREP_GROUPS.map((group) => (
            <div key={group.title} className="d8-prep-group">
              <p className="d8-prep-group-title">{group.title}</p>
              <ul className="d8-prep-list">
                {group.items.map((item) => {
                  const on = checked.includes(item.key);
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        className={`d8-check${on ? " is-on" : ""}`}
                        onClick={() => toggle(item.key)}
                        disabled={isLocked}
                        aria-pressed={on}
                      >
                        <span className="d8-check-box" aria-hidden>
                          {on ? "✓" : ""}
                        </span>
                        <span className="d8-check-main">
                          <span className="d8-check-label">{item.label}</span>
                          <span className="d8-check-hint">{item.hint}</span>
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

      {/* ───────────── Submit ───────────── */}
      {!isLocked && (
        <div className="d8-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Finish Stage 5 →"}
          </button>
          {!submitReady && (
            <p className="d8-continue-hint">
              Check your 3 pitch boxes — know it, say it, time it — to lock
              Stage 5.
            </p>
          )}
        </div>
      )}

      {/* ───────────── Locked banner ───────────── */}
      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Day 8. Done. Your pitch is by heart and your booth is ready. One
            sleep until Demo Day.
          </span>
          <div className="pb-locked-actions">
            <button
              type="button"
              className="pb-edit-btn"
              onClick={handleEdit}
              disabled={pendingEdit}
            >
              {pendingEdit ? "Opening…" : "✎ Edit"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="d8-error" role="alert">
          {error}
        </p>
      )}

      {showCelebration && (
        <Celebration
          title="Stage 5 — done."
          message="You can say your pitch by heart and your booth is ready. Tomorrow you walk in. You walk out a brand."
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
