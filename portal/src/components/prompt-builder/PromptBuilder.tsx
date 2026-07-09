"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type {
  PromptContext,
  PromptField,
} from "@/lib/prompt-builder/types";
import { getPromptBuilderConfig } from "@/lib/prompt-builder/registry";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import { SaveStatus, type SaveState } from "@/components/save-status";
import "./prompt-builder.css";

type SaveDraftResult = { error: string } | { ok: true };
type SubmitResult = { error: string } | { ok: true };
type RedoResult = { error: string } | { ok: true };

type Props = {
  /** Key into the prompt builder config registry, e.g. "day-1". */
  dayKey: string;
  ctx: PromptContext;
  /** Hydrate the form if the girl already saved a draft earlier. */
  initialInputs?: Record<string, string>;
  /** Hydrate the output fields if she submitted before. */
  initialOutputs?: Record<string, string>;
  /** True if Day N is already COMPLETED — locks the form into read-only. */
  isLocked?: boolean;
  /**
   * Saves the input draft (worldDump JSON) and logs PromptHistory.
   * Called when she copies the prompt or pastes back.
   */
  onSaveDraft: (data: {
    inputs: Record<string, string>;
    builtPrompt: string;
  }) => Promise<SaveDraftResult>;
  /**
   * Optional lenient autosave. Fires on a debounce whenever she edits the
   * inputs OR the post-ChatGPT outputs, so a page refresh never loses
   * in-progress work. Unlike onSaveDraft it must accept partial data and
   * must NOT log PromptHistory.
   */
  onAutosave?: (data: {
    inputs: Record<string, string>;
    outputs: Record<string, string>;
  }) => Promise<SaveDraftResult>;
  /**
   * Final submit: writes the picked-idea outputs to Brand columns and
   * flips DayProgress. The component disables itself after success.
   */
  onSubmit: (outputs: Record<string, string>) => Promise<SubmitResult>;
  /**
   * Optional: when present + the day is locked, shows an "Edit" button
   * that reopens the day WITHOUT clearing any data — just flips
   * DayProgress back to IN_PROGRESS on the server so the form is
   * editable again.
   */
  onEdit?: () => Promise<RedoResult>;
  /**
   * Optional: when present + the day is locked, shows a "Start over"
   * button that clears outputs + flips DayProgress back to IN_PROGRESS.
   */
  onRedo?: () => Promise<RedoResult>;
};

function isEmpty(s: string | undefined | null): boolean {
  return !s || !s.trim();
}

/**
 * Algorithmic prompt builder. Form on the left, live preview on the right.
 * The component is dumb about WHAT day it is — it just renders the config
 * and routes draft/final saves through the supplied server actions.
 */
export function PromptBuilder({
  dayKey,
  ctx,
  initialInputs = {},
  initialOutputs = {},
  isLocked = false,
  onSaveDraft,
  onAutosave,
  onSubmit,
  onEdit,
  onRedo,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();
  const maybeConfig = getPromptBuilderConfig(dayKey);
  if (!maybeConfig) {
    // Hard-fail loudly — this only happens if a day route is wired with a
    // dayKey that isn't in the registry. Throwing keeps the rest of the
    // component type-narrowed and skips React's Rules-of-Hooks footgun.
    throw new Error(`PromptBuilder: no config registered for "${dayKey}"`);
  }
  const config = maybeConfig;

  // Seed inputs with config defaults, then overlay any saved draft.
  const seededInputs: Record<string, string> = {};
  for (const f of config.inputFields) {
    seededInputs[f.id] =
      initialInputs[f.id] ??
      (f.defaultValue !== undefined ? String(f.defaultValue) : "");
  }
  const [inputs, setInputs] = useState<Record<string, string>>(seededInputs);

  const seededOutputs: Record<string, string> = {};
  for (const f of config.outputFields) {
    seededOutputs[f.id] = initialOutputs[f.id] ?? "";
  }
  const [outputs, setOutputs] = useState<Record<string, string>>(seededOutputs);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [pendingDraft, startDraftSave] = useTransition();
  const [pendingSubmit, startSubmit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();
  // Fires only on the user's THIS-session submit (not on hydrating an
  // already-locked day). Closes when she taps anywhere.
  const [showCelebration, setShowCelebration] = useState(false);
  // When the girl manually edits the preview, customPrompt holds her
  // version and the form stops driving the preview. "Reset to auto-built"
  // sets this back to null.
  const [customPrompt, setCustomPrompt] = useState<string | null>(null);
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [showOutputs, setShowOutputs] = useState<boolean>(
    Object.values(initialOutputs).some((v) => v && v.trim().length > 0)
  );
  const [submitted, setSubmitted] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  // Hand the day's intro copy to Rayda's bubble — it lives in her
  // dialogue instead of a separate card on the page. Clears on unmount.
  useEffect(() => {
    setPageDefault(config.intro);
    return () => setPageDefault(null);
  }, [config.intro, setPageDefault]);

  // ── Debounced autosave — persists partial inputs + outputs so a refresh
  // mid-typing never loses her work. Skips the first run (initial state
  // already matches the server) and never runs once locked/submitted. ──
  const hasMounted = useRef(false);
  useEffect(() => {
    if (!onAutosave) return;
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    if (isLocked || submitted) return;
    setSaveState("saving");
    const t = window.setTimeout(() => {
      void (async () => {
        const result = await onAutosave({ inputs, outputs });
        setSaveState("error" in result ? "error" : "saved");
      })();
    }, 800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs, outputs]);

  // Live-built prompt — recomputes on every keystroke.
  const builtPrompt = useMemo(
    () => config.buildPrompt(inputs, ctx),
    [config, inputs, ctx]
  );
  // What we actually copy / send. Her edits win when she's diverged.
  const effectivePrompt = customPrompt ?? builtPrompt;
  const hasDivergedFromAutoBuilt =
    customPrompt !== null && customPrompt !== builtPrompt;

  const requiredInputs = config.inputFields.filter((f) => f.required);
  const allRequiredFilled = requiredInputs.every((f) => !isEmpty(inputs[f.id]));

  const requiredOutputs = config.outputFields.filter((f) => f.required);
  const allOutputsFilled = requiredOutputs.every(
    (f) => !isEmpty(outputs[f.id])
  );

  function setInput(id: string, value: string) {
    setInputs((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors((e) => ({ ...e, [id]: "" }));
  }
  function setOutput(id: string, value: string) {
    setOutputs((prev) => ({ ...prev, [id]: value }));
  }

  function validateInputs(): boolean {
    const next: Record<string, string> = {};
    for (const f of config.inputFields) {
      const v = inputs[f.id] ?? "";
      if (f.required && isEmpty(v)) {
        next[f.id] = "I need an answer here to keep going. Even a short one.";
        continue;
      }
      if (f.validate) {
        const msg = f.validate(v);
        if (msg) next[f.id] = msg;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleCopyAndOpen() {
    if (isLocked) return;
    if (!validateInputs()) return;
    setGlobalError(null);

    startDraftSave(async () => {
      // Save the EFFECTIVE prompt (her edits if any), so PromptHistory
      // reflects exactly what she sent to ChatGPT.
      const result = await onSaveDraft({ inputs, builtPrompt: effectivePrompt });
      if ("error" in result) {
        setGlobalError(result.error);
        return;
      }

      // Copy first (must run in the user-gesture transition for clipboard
      // permission). Then open ChatGPT. Then reveal the output stage.
      try {
        await navigator.clipboard.writeText(effectivePrompt);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 3500);
      } catch {
        // Clipboard can fail in some embedded contexts; fall back to
        // selecting the preview so she can manually copy.
      }
      window.open(config.target.url, "_blank", "noopener,noreferrer");
      setShowOutputs(true);
    });
  }

  function handleEdit() {
    if (!onEdit) return;
    setGlobalError(null);
    startRedo(async () => {
      const result = await onEdit();
      if ("error" in result) {
        setGlobalError(result.error);
        return;
      }
      // Server flipped DayProgress without clearing data; refresh so
      // the parent page re-renders with isLocked = false. Outputs stay.
      router.refresh();
    });
  }

  function handleRedo() {
    if (!onRedo) return;
    const confirmed = window.confirm(
      "Start over? Your idea, audience, and brand story will be cleared so you can pick again. The form you filled in (problem, audience, etc.) stays — that way you don't have to retype everything."
    );
    if (!confirmed) return;
    setGlobalError(null);
    startRedo(async () => {
      const result = await onRedo();
      if ("error" in result) {
        setGlobalError(result.error);
        return;
      }
      // Server flipped DayProgress + cleared outputs; refresh so the
      // parent page re-renders with isLocked = false and empty outputs.
      router.refresh();
    });
  }

  function handleSubmit() {
    if (isLocked || submitted) return;
    if (!allOutputsFilled) return;
    setGlobalError(null);

    startSubmit(async () => {
      const result = await onSubmit(outputs);
      if ("error" in result) {
        setGlobalError(result.error);
        return;
      }
      setSubmitted(true);
      setShowCelebration(true);
    });
  }

  const readOnly = isLocked || submitted;

  return (
    <div className="pb-shell">
      {/* Intro is now hoisted into Rayda's speech bubble at the top of
          the (app) layout — see the useEffect above. Subtitle (if any)
          stays inline as a small hand-written nudge. */}
      {config.subtitle && (
        <p
          className="pb-subtitle"
          style={{
            margin: 0,
            fontFamily: "var(--font-hand)",
            fontSize: 15,
            color: "var(--brown)",
          }}
        >
          {config.subtitle}
        </p>
      )}

      {/* "How to use" — 5 step cards, cleaner layout */}
      <ol className="pb-howto">
        {[
          { emoji: "✎", label: "Fill in the blanks" },
          { emoji: "📋", label: "Copy your prompt" },
          { emoji: "🤖", label: `Paste in ${config.target.name}` },
          { emoji: "⭐", label: "Pick your favorite idea" },
          { emoji: "✓", label: "Bring it back & lock it in" },
        ].map((step, i) => (
          <li key={i} className="pb-howto-step">
            <span className="pb-howto-n">{i + 1}</span>
            <span className="pb-howto-emoji" aria-hidden>
              {step.emoji}
            </span>
            <span className="pb-howto-label">{step.label}</span>
          </li>
        ))}
      </ol>

      {onAutosave && !readOnly && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: -4,
          }}
        >
          <SaveStatus state={saveState} />
        </div>
      )}

      {/* Form ◀▶ live preview */}
      <div className="pb-grid">
        {/* LEFT: form */}
        <form
          className="pb-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleCopyAndOpen();
          }}
        >
          {config.inputFields.map((f) => (
            <Field
              key={f.id}
              field={f}
              value={inputs[f.id] ?? ""}
              error={errors[f.id]}
              onChange={(v) => setInput(f.id, v)}
              disabled={readOnly}
            />
          ))}

          <div className="pb-actions">
            <button
              type="submit"
              className="pb-cta-primary"
              disabled={!allRequiredFilled || pendingDraft || readOnly}
            >
              {pendingDraft
                ? "Saving…"
                : `Copy prompt & open ${config.target.name} →`}
            </button>
            {copied && (
              <span className="pb-copied">
                ✓ Copied. Paste it in {config.target.name}.
              </span>
            )}
          </div>

          {globalError && (
            <p className="pb-field-error" role="alert">
              {globalError}
            </p>
          )}
        </form>

        {/* RIGHT: live preview (editable) */}
        <aside className="pb-preview" aria-label="Live prompt preview">
          <div className="pb-preview-head">
            <p className="pb-preview-eyebrow">
              {isEditingPrompt
                ? "Your prompt · editing"
                : hasDivergedFromAutoBuilt
                ? "Your prompt · edited"
                : "Your prompt · live"}
            </p>
            <div className="pb-preview-actions">
              {!isEditingPrompt && (
                <button
                  type="button"
                  className="pb-preview-btn"
                  onClick={() => {
                    setCustomPrompt(effectivePrompt);
                    setIsEditingPrompt(true);
                  }}
                  disabled={readOnly}
                >
                  ✎ Edit
                </button>
              )}
              {isEditingPrompt && (
                <button
                  type="button"
                  className="pb-preview-btn"
                  onClick={() => setIsEditingPrompt(false)}
                >
                  Done
                </button>
              )}
              {hasDivergedFromAutoBuilt && !isEditingPrompt && (
                <button
                  type="button"
                  className="pb-preview-btn"
                  onClick={() => {
                    setCustomPrompt(null);
                    setIsEditingPrompt(false);
                  }}
                  title="Throw away your edits and let the form drive the prompt again"
                >
                  ↺ Reset
                </button>
              )}
            </div>
          </div>

          {builtPrompt.trim().length > 0 || customPrompt ? (
            isEditingPrompt ? (
              <textarea
                className="pb-preview-body pb-preview-body-editable"
                value={effectivePrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                spellCheck={false}
                aria-label="Edit prompt"
              />
            ) : (
              <pre className="pb-preview-body">{effectivePrompt}</pre>
            )
          ) : (
            <p className="pb-preview-empty">
              Fill in the form. Watch the prompt build itself here.
            </p>
          )}
        </aside>
      </div>

      {/* Output stage — reveals after she copies + opens ChatGPT */}
      {showOutputs && (
        <section className="pb-output-stage">
          <p className="pb-output-eyebrow">When you come back from {config.target.name}</p>
          <h2 className="pb-output-title">Paste the idea you picked.</h2>
          <p className="pb-output-sub">
            ChatGPT gave you 3 ideas, you picked one, you sharpened it. Drop
            the final pieces here — that's what your brand kit will use the
            rest of camp.
          </p>

          <div style={{ display: "grid", gap: 18 }}>
            {config.outputFields.map((f) => (
              <Field
                key={f.id}
                field={f}
                value={outputs[f.id] ?? ""}
                onChange={(v) => setOutput(f.id, v)}
                disabled={readOnly}
              />
            ))}
          </div>

          <button
            type="button"
            className="pb-submit"
            onClick={handleSubmit}
            disabled={!allOutputsFilled || pendingSubmit || readOnly}
          >
            {submitted || isLocked
              ? "✓ Day 1 locked"
              : pendingSubmit
              ? "Saving…"
              : "Submit Day 1 →"}
          </button>
        </section>
      )}

      {(submitted || isLocked) && (
        <div className="pb-locked-banner">
          <span>
            Day {config.day}. Done. You found your spark. Tomorrow your brand gets a face.
          </span>
          <div className="pb-locked-actions">
            {onEdit && (
              <button
                type="button"
                className="pb-edit-btn"
                onClick={handleEdit}
                disabled={pendingRedo}
              >
                {pendingRedo ? "Opening…" : "✎ Edit"}
              </button>
            )}
            {onRedo && (
              <button
                type="button"
                className="pb-redo-btn"
                onClick={handleRedo}
                disabled={pendingRedo}
              >
                ↺ Start over
              </button>
            )}
          </div>
        </div>
      )}

      {showCelebration && (
        <Celebration
          title={`Day ${config.day} done!`}
          message={`You found your spark. Brand named. Story locked. Khalas — tomorrow your brand gets a face.`}
          ctaLabel="See your journey"
          ctaHref="/journey"
          onClose={() => setShowCelebration(false)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------ */

function Field({
  field,
  value,
  error,
  onChange,
  disabled,
}: {
  field: PromptField;
  value: string;
  error?: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const isText = field.type === "long_text" || field.type === "short_text";
  return (
    <div className="pb-field">
      <label className="pb-field-label" htmlFor={`pb-${field.id}`}>
        {field.label}
        {field.required ? (
          <span className="pb-field-required" aria-hidden>
            *
          </span>
        ) : (
          <span className="pb-field-optional">optional</span>
        )}
      </label>
      {field.helper && <p className="pb-field-helper">{field.helper}</p>}

      {field.type === "long_text" && (
        <textarea
          id={`pb-${field.id}`}
          className="pb-textarea"
          value={value}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
      )}
      {field.type === "short_text" && (
        <input
          id={`pb-${field.id}`}
          type="text"
          className="pb-input"
          value={value}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
      )}
      {field.type === "number" && (
        <input
          id={`pb-${field.id}`}
          type="number"
          className="pb-number"
          value={value}
          min={field.min}
          max={field.max}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
      )}
      {field.type === "chips" && field.options && (
        <div className="pb-chips" role="radiogroup" aria-labelledby={`pb-${field.id}`}>
          {field.options.map((opt) => {
            const picked = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={picked}
                disabled={disabled}
                className={`pb-chip${picked ? " is-picked" : ""}`}
                onClick={() => onChange(opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
      {field.type === "cards" && field.options && (
        <div className="pb-cards" role="radiogroup" aria-labelledby={`pb-${field.id}`}>
          {field.options.map((opt) => {
            const picked = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={picked}
                disabled={disabled}
                className={`pb-card${picked ? " is-picked" : ""}`}
                onClick={() => onChange(picked ? "" : opt.value)}
              >
                {opt.emoji && <span className="pb-card-emoji" aria-hidden>{opt.emoji}</span>}
                <span className="pb-card-label">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p className="pb-field-error" role="alert">
          {error}
        </p>
      )}
      {isText && field.maxLength && (
        <p className="pb-field-counter">
          {value.length} / {field.maxLength}
        </p>
      )}
    </div>
  );
}
