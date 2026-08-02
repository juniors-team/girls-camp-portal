"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Celebration } from "@/components/celebration/Celebration";
import { useRayda } from "@/components/rayda-context";
import type { ColorPalette } from "@/lib/day-2-types";
import type { BrandKind } from "@/lib/day-3-types";
import type { PromptContext } from "@/lib/prompt-builder/types";
import {
  LOVABLE_URL,
  LOVABLE_DAILY_CREDITS,
  GOOGLE_SIGNUP_URL,
  MAX_LOVABLE_PAGES,
  PAGE_NAME_MAX,
  PAGE_DESC_MAX,
  CUSTOM_PAGE_TYPE,
  buildLovablePrompt,
  defaultPageDescription,
  groupedPageTypes,
  makeLovablePage,
  pageTypeFor,
  starterLovablePlan,
  type LovablePage,
  type LovablePlan,
} from "@/lib/lovable";
import {
  saveGmailAction,
  saveLovablePlanAction,
  submitDay4FoundationAction,
  editDay4FoundationAction,
  redoDay4FoundationAction,
} from "./actions";
import "./day3.css";
import "@/components/prompt-builder/prompt-builder.css";

const RAYDA_INTRO =
  "Day 4. Every brand needs a home on the internet. Today you plan your pages, and Lovable builds the whole site from one prompt. You get 5 free credits a day — so start now, and keep going tomorrow.";

type StepKey = "email" | "pages" | "prompt";

type Props = {
  brandName: string;
  vibeImageUrl: string | null;
  logo2DUrl: string | null;
  colors: ColorPalette;
  tone: string[];
  brandKind: BrandKind | null;
  initialPlan: LovablePlan;
  emailStepOn: boolean;
  secretsReady: boolean;
  initialEmail: string;
  hasPassword: boolean;
  ctx: PromptContext;
  isLocked: boolean;
};

export function Day4FoundationView({
  brandName,
  vibeImageUrl,
  logo2DUrl,
  colors,
  tone,
  brandKind,
  initialPlan,
  emailStepOn,
  secretsReady,
  initialEmail,
  hasPassword,
  ctx,
  isLocked,
}: Props) {
  const router = useRouter();
  const { setPageDefault } = useRayda();

  useEffect(() => {
    setPageDefault(RAYDA_INTRO);
    return () => setPageDefault(null);
  }, [setPageDefault]);

  // ── Which steps exist (email is conditional) ──
  const steps: StepKey[] = emailStepOn
    ? ["email", "pages", "prompt"]
    : ["pages", "prompt"];
  const stepTitles: Record<StepKey, string> = {
    email: "Create your Gmail",
    pages: "Plan your pages",
    prompt: "Build it on Lovable",
  };
  const [stepIndex, setStepIndex] = useState<number>(isLocked ? steps.length - 1 : 0);
  const step = steps[stepIndex];

  // ── Page plan ──
  // Seed a starter when she has nothing yet, AND auto-fill any empty
  // description with brand-aware, prompt-ready copy so no field is ever blank
  // (custom pages stay blank — she writes those herself).
  const [pages, setPages] = useState<LovablePage[]>(() => {
    const base = initialPlan.pages.length
      ? initialPlan.pages
      : starterLovablePlan(brandKind, brandName).pages;
    return base.map((p) =>
      p.description.trim() || p.type === CUSTOM_PAGE_TYPE
        ? p
        : { ...p, description: defaultPageDescription(p.type, { brandName }) }
    );
  });
  const [showMore, setShowMore] = useState(false);

  // ── Email state ──
  const [emailLocal, setEmailLocal] = useState<string>(
    initialEmail ? initialEmail.replace(/@gmail\.com$/i, "") : ""
  );
  const [password, setPassword] = useState<string>("");
  const [showPw, setShowPw] = useState(false);
  const [savedEmail, setSavedEmail] = useState<string>(initialEmail);
  const [pwOnFile, setPwOnFile] = useState<boolean>(hasPassword);
  const [emailSaved, setEmailSaved] = useState(false);

  const [savingPlan, startSavePlan] = useTransition();
  const [savingEmail, startSaveEmail] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [pendingEdit, startEdit] = useTransition();
  const [pendingRedo, startRedo] = useTransition();

  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  // ── Auto-save the plan (debounced) ──
  // Persist on mount when we changed the plan vs what's in the DB — i.e. we
  // seeded a starter (empty DB) or backfilled an empty description. Otherwise
  // skip that first redundant save.
  const needsInitialSave =
    initialPlan.pages.length === 0 ||
    initialPlan.pages.some(
      (p) => p.type !== CUSTOM_PAGE_TYPE && !p.description.trim()
    );
  const hasMounted = useRef(needsInitialSave);
  useEffect(() => {
    if (!hasMounted.current) { hasMounted.current = true; return; }
    if (isLocked) return;
    const t = window.setTimeout(() => {
      startSavePlan(async () => {
        const result = await saveLovablePlanAction({ pages });
        if ("error" in result) setError(result.error);
      });
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages]);

  const groups = useMemo(() => groupedPageTypes(brandKind), [brandKind]);
  const primaryGroups = groups.filter((g) => g.primary);
  const moreGroups = groups.filter((g) => !g.primary);

  const lovablePrompt = useMemo(
    () => buildLovablePrompt(ctx, { pages }, { brandName, brandKind }),
    [ctx, pages, brandName, brandKind]
  );

  // ── Plan editing ──
  function addPage(type: string) {
    if (isLocked) return;
    setError(null);
    setPages((prev) =>
      prev.length >= MAX_LOVABLE_PAGES
        ? prev
        : [...prev, makeLovablePage(type, { brandName })]
    );
  }
  function removePage(id: string) {
    setPages((prev) => prev.filter((p) => p.id !== id));
  }
  function movePage(id: string, dir: -1 | 1) {
    setPages((prev) => {
      const i = prev.findIndex((p) => p.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }
  function editPage(id: string, patch: Partial<LovablePage>) {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }
  function countOfType(type: string): number {
    return pages.filter((p) => p.type === type).length;
  }

  // ── Email ──
  function saveEmail() {
    if (isLocked) return;
    setError(null);
    setEmailSaved(false);
    startSaveEmail(async () => {
      const result = await saveGmailAction({
        email: emailLocal,
        password,
      });
      if ("error" in result) { setError(result.error); return; }
      const full = `${emailLocal.trim().toLowerCase()}@gmail.com`;
      setSavedEmail(full);
      if (password.trim()) setPwOnFile(true);
      setPassword("");
      setEmailSaved(true);
      window.setTimeout(() => setEmailSaved(false), 3500);
    });
  }

  // ── Prompt ──
  async function copyPromptAndOpen() {
    setError(null);
    try {
      await navigator.clipboard.writeText(lovablePrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3500);
    } catch {
      setError("Couldn't copy automatically — select the text and copy it.");
    }
    window.open(LOVABLE_URL, "_blank", "noopener,noreferrer");
  }

  // ── Nav ──
  function goNext() {
    setError(null);
    setStepIndex((s) => Math.min(steps.length - 1, s + 1));
  }
  function goBack() {
    setError(null);
    setStepIndex((s) => Math.max(0, s - 1));
  }

  function handleSubmit() {
    setError(null);
    startSubmit(async () => {
      const result = await submitDay4FoundationAction();
      if ("error" in result) { setError(result.error); return; }
      setShowCelebration(true);
    });
  }
  function handleEdit() {
    setError(null);
    startEdit(async () => {
      const result = await editDay4FoundationAction();
      if ("error" in result) { setError(result.error); return; }
      router.refresh();
    });
  }
  function handleRedo() {
    const ok = window.confirm(
      "Start Day 4 over? Your pages will be cleared. Your Gmail and all earlier work stays."
    );
    if (!ok) return;
    setError(null);
    startRedo(async () => {
      const result = await redoDay4FoundationAction();
      if ("error" in result) { setError(result.error); return; }
      setPages(starterLovablePlan(brandKind, brandName).pages);
      router.refresh();
    });
  }

  const emailReady = !emailStepOn || Boolean(savedEmail);
  const submitReady = pages.length > 0 && emailReady;

  return (
    <div className="d3-shell">
      {/* ── Recap row ── */}
      <section className="d3-recap">
        {vibeImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={vibeImageUrl} alt="Your vibe" className="d3-recap-vibe" />
        )}
        <div className="d3-recap-meta">
          <p className="d3-recap-eyebrow">Building on Days 1 + 2</p>
          <p className="d3-recap-brand">{brandName}</p>
          {tone.length > 0 && (
            <p className="d3-recap-tone"><i>Tone:</i> {tone.join(", ")}</p>
          )}
          <div className="d3-recap-swatches">
            <span style={{ background: colors.main }} title={colors.main} />
            <span style={{ background: colors.accent1 }} title={colors.accent1} />
            <span style={{ background: colors.accent2 }} title={colors.accent2} />
          </div>
        </div>
        {logo2DUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo2DUrl} alt="Your logo" className="d3-recap-logo" />
        )}
      </section>

      {/* ── Step bar ── */}
      <div className="d3-steps">
        <div className="d3-steps-meta">
          <p className="d3-steps-eyebrow">
            Step {stepIndex + 1} of {steps.length}
          </p>
          <p className="d3-steps-title">{stepTitles[step]}</p>
        </div>
        <div className="d3-steps-nav">
          <span className="d3-steps-dots" aria-hidden>
            {steps.map((s, i) => (
              <span key={s} className={`d3-dot${i <= stepIndex ? " is-on" : ""}`} />
            ))}
          </span>
          {stepIndex > 0 && (
            <button type="button" className="v3-soft-btn" onClick={goBack}>
              ← Back
            </button>
          )}
          {stepIndex < steps.length - 1 && (
            <button type="button" className="v3-glossy" onClick={goNext}>
              Next →
            </button>
          )}
        </div>
      </div>

      {/* ── STEP · Create your Gmail ── */}
      {step === "email" && (
        <section className="d3-block">
          <header className="d3-block-head">
            <span className="d3-block-n">1</span>
            <h2 className="d3-block-title">Create your Gmail</h2>
          </header>
          <div className="d3-block-body">
            <p className="d3-helper">
              To build on Lovable you need an email. Let&apos;s make a fresh one
              named after your brand — you&apos;ll use it to sign in. First,
              choose your email and a password here so we keep them safe for you.
            </p>

            {!secretsReady && (
              <p className="d3-soft-note">
                Saving isn&apos;t fully set up yet — ask your camp lead. You can
                still see the steps below.
              </p>
            )}

            {/* Email address */}
            <div className="d3-email-field">
              <label className="d3-field-label" htmlFor="d3-email">
                Your brand email
              </label>
              <div className="d3-email-wrap">
                <input
                  id="d3-email"
                  className="d3-input d3-input-local"
                  value={emailLocal}
                  onChange={(e) => setEmailLocal(e.target.value.replace(/\s/g, ""))}
                  placeholder="mybrand"
                  spellCheck={false}
                  autoComplete="off"
                  disabled={isLocked}
                />
                <span className="d3-email-suffix">@gmail.com</span>
              </div>
            </div>

            {/* Password */}
            <div className="d3-email-field">
              <label className="d3-field-label" htmlFor="d3-pw">
                A password you&apos;ll remember
              </label>
              <div className="d3-pw-wrap">
                <input
                  id="d3-pw"
                  className="d3-input"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={pwOnFile ? "•••••••• (saved — type to change)" : "at least 8 characters"}
                  autoComplete="new-password"
                  disabled={isLocked}
                />
                <button
                  type="button"
                  className="d3-pw-eye"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? "🙈" : "👁️"}
                </button>
              </div>
              <p className="d3-code-meta">
                Your camp lead keeps this safe. You&apos;ll see it as dots — nobody
                else sees it on your screen.
              </p>
            </div>

            <div className="d3-actions">
              <button
                type="button"
                className="v3-glossy"
                onClick={saveEmail}
                disabled={isLocked || savingEmail || !emailLocal.trim()}
              >
                {savingEmail ? "Saving…" : savedEmail ? "Update email" : "Save email"}
              </button>
              {emailSaved && <span className="d3-copied">✓ Saved.</span>}
              {savedEmail && !emailSaved && (
                <span className="d3-saved-chip">
                  ✓ {savedEmail}
                  {pwOnFile ? " · password saved" : ""}
                </span>
              )}
            </div>

            {/* Guided Google account creation */}
            <div className="d3-guide">
              <p className="d3-substep-title">Now make it real ↓</p>
              <p className="d3-helper">
                Open Google&apos;s sign-up and follow along using the email and
                password you just picked. Do this with your camp lead.
              </p>
              <ol className="d3-numlist">
                <li>
                  Tap <strong>Open Google sign-up</strong> below.
                </li>
                <li>
                  For first name, use your <strong>brand name</strong>. (A last
                  name isn&apos;t important — ask your lead.)
                </li>
                <li>
                  When it asks for a username, type{" "}
                  <strong>{savedEmail ? savedEmail.replace(/@gmail\.com$/i, "") : "your email"}</strong>{" "}
                  — the part before <em>@gmail.com</em>.
                </li>
                <li>
                  Set the <strong>same password</strong> you saved here.
                </li>
                <li>
                  Finish the steps with your camp lead (they&apos;ll help with any
                  phone or birthday questions).
                </li>
              </ol>
              <div className="d3-actions">
                <a
                  className="v3-glossy d3-linkbtn"
                  href={GOOGLE_SIGNUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Google sign-up →
                </a>
              </div>
              <p className="d3-fineprint">
                Done? Next you&apos;ll use <strong>{savedEmail || "your new email"}</strong>{" "}
                to sign into Lovable.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── STEP · Plan your pages ── */}
      {step === "pages" && (
        <section className="d3-block">
          <header className="d3-block-head">
            <span className="d3-block-n">{emailStepOn ? 2 : 1}</span>
            <h2 className="d3-block-title">Plan your pages</h2>
          </header>
          <div className="d3-block-body">
            <p className="d3-helper">
              How many pages does your site have, and what&apos;s on each one? Tap
              a page type to add it — the ones for a{" "}
              <strong>{brandKind ?? "brand"}</strong> are up top. Then rename it and
              say what goes on it in your own words.
            </p>

            {/* Pills — primary groups (universal + her kind) always shown */}
            <div className="d3-pill-groups">
              {primaryGroups.map((g) => (
                <div key={g.group} className="d3-pill-group">
                  <p className="d3-pill-group-label">{g.label}</p>
                  <div className="d3-pills">
                    {g.items.map((it) => {
                      const n = countOfType(it.value);
                      return (
                        <button
                          key={it.value}
                          type="button"
                          className={`d3-pill${n > 0 ? " is-in" : ""}`}
                          onClick={() => addPage(it.value)}
                          disabled={isLocked || pages.length >= MAX_LOVABLE_PAGES}
                          title={it.blurb}
                        >
                          <span aria-hidden>{it.emoji}</span> {it.label}
                          {n > 0 && <span className="d3-pill-count">{n}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Other brand kinds collapse under "More" */}
              {moreGroups.length > 0 && (
                <>
                  <button
                    type="button"
                    className="d3-more-toggle"
                    onClick={() => setShowMore((v) => !v)}
                  >
                    {showMore ? "Hide" : "More page types"} {showMore ? "▲" : "▾"}
                  </button>
                  {showMore &&
                    moreGroups.map((g) => (
                      <div key={g.group} className="d3-pill-group">
                        <p className="d3-pill-group-label">{g.label}</p>
                        <div className="d3-pills">
                          {g.items.map((it) => {
                            const n = countOfType(it.value);
                            return (
                              <button
                                key={it.value}
                                type="button"
                                className={`d3-pill${n > 0 ? " is-in" : ""}`}
                                onClick={() => addPage(it.value)}
                                disabled={isLocked || pages.length >= MAX_LOVABLE_PAGES}
                                title={it.blurb}
                              >
                                <span aria-hidden>{it.emoji}</span> {it.label}
                                {n > 0 && <span className="d3-pill-count">{n}</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </>
              )}
            </div>

            {/* The plan */}
            <p className="d3-count">
              Your site: <strong>{pages.length}</strong> page{pages.length === 1 ? "" : "s"}
              {savingPlan && " · Saving…"}
              {pages.length >= MAX_LOVABLE_PAGES && " · that's the max"}
            </p>

            <div className="d3-planlist">
              {pages.map((p, i) => {
                const def = pageTypeFor(p.type);
                return (
                  <div key={p.id} className="d3-planrow">
                    <div className="d3-planrow-head">
                      <span className="d3-page-n">{i + 1}</span>
                      <span className="d3-page-emoji" aria-hidden>{def?.emoji ?? "📄"}</span>
                      <input
                        className="d3-planrow-name"
                        value={p.name}
                        maxLength={PAGE_NAME_MAX}
                        onChange={(e) => editPage(p.id, { name: e.target.value })}
                        placeholder={def?.defaultName ?? "Page name"}
                        disabled={isLocked}
                      />
                      <div className="d3-planrow-move">
                        <button
                          type="button"
                          onClick={() => movePage(p.id, -1)}
                          disabled={isLocked || i === 0}
                          aria-label="Move up"
                        >↑</button>
                        <button
                          type="button"
                          onClick={() => movePage(p.id, 1)}
                          disabled={isLocked || i === pages.length - 1}
                          aria-label="Move down"
                        >↓</button>
                        <button
                          type="button"
                          className="d3-planrow-remove"
                          onClick={() => removePage(p.id)}
                          disabled={isLocked}
                          aria-label="Remove page"
                        >✕</button>
                      </div>
                    </div>
                    <textarea
                      className="d3-planrow-desc"
                      value={p.description}
                      maxLength={PAGE_DESC_MAX}
                      onChange={(e) => editPage(p.id, { description: e.target.value })}
                      placeholder={def?.blurb ?? "What goes on this page?"}
                      disabled={isLocked}
                      rows={2}
                    />
                  </div>
                );
              })}
              {pages.length === 0 && (
                <p className="d3-soft-note">
                  No pages yet — tap a page type above to start.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── STEP · Build it on Lovable ── */}
      {step === "prompt" && (
        <section className="d3-block">
          <header className="d3-block-head">
            <span className="d3-block-n">{emailStepOn ? 3 : 2}</span>
            <h2 className="d3-block-title">Build it on Lovable</h2>
          </header>
          <div className="d3-block-body">
            <p className="d3-helper">
              Here&apos;s your whole site described in one prompt — your brand,
              your colors, your {pages.length} page{pages.length === 1 ? "" : "s"}.
              Copy it, open Lovable{savedEmail ? ` (sign in with ${savedEmail})` : ""},
              and paste it into the chat. Lovable builds the site for you.
            </p>

            <div className="d3-preview">
              <p className="d3-preview-eyebrow">Your Lovable prompt · live</p>
              <pre className="d3-preview-body">{lovablePrompt}</pre>
            </div>

            <div className="d3-actions">
              <button
                type="button"
                className="v3-glossy"
                onClick={copyPromptAndOpen}
                disabled={isLocked || pages.length === 0}
              >
                Copy prompt &amp; open Lovable →
              </button>
              {copied && <span className="d3-copied">✓ Copied. Paste it into Lovable.</span>}
            </div>

            {/* Credits explainer — the heart of the Days 4–6 rhythm */}
            <div className="d3-credits">
              <p className="d3-credits-title">
                <span aria-hidden>⚡</span> You get {LOVABLE_DAILY_CREDITS} free
                credits every day
              </p>
              <p className="d3-helper">
                Each message you send Lovable uses one credit. When they run out,
                they come back <strong>tomorrow</strong> — that&apos;s why we build
                across three days:
              </p>
              <ul className="d3-credits-list">
                <li><strong>Today (Day 4):</strong> paste your prompt — Lovable makes your first site.</li>
                <li><strong>Day 5:</strong> fresh credits — fix the words, colors, and add pages.</li>
                <li><strong>Day 6:</strong> fresh credits — final polish, then publish your live link.</li>
              </ul>
              <p className="d3-fineprint">
                Tip: look at what you got before spending the next credit. Ask for
                one clear change at a time.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── Submit (last step) ── */}
      {stepIndex === steps.length - 1 && !isLocked && (
        <div className="d3-continue">
          <button
            type="button"
            className="v3-glossy"
            onClick={handleSubmit}
            disabled={!submitReady || submitting}
          >
            {submitting ? "Saving…" : "Submit Day 4 →"}
          </button>
          {!submitReady && (
            <p className="d3-continue-hint">
              {pages.length === 0
                ? "Add at least one page first."
                : "Create your Gmail first — that's your Lovable login."}
            </p>
          )}
        </div>
      )}

      {/* ── Locked banner ── */}
      {isLocked && (
        <div className="pb-locked-banner" style={{ position: "relative", zIndex: 5 }}>
          <span>
            Day 4. Done. Your site is building on Lovable. Tomorrow you get 5 fresh
            credits to make it better.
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
        <p className="d3-error" role="alert">{error}</p>
      )}

      {showCelebration && (
        <Celebration
          title="Day 4 done!"
          message="Your site is building on Lovable. Tomorrow you get 5 fresh credits to make it even better."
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
