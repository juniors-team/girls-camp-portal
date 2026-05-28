"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { submitSquadName, type LoginResult } from "@/lib/auth-actions";
import { GirlsCampLogo } from "@/components/girls-camp-logo/GirlsCampLogo";
import "./entry.css";

const CAMP_NAME = process.env.NEXT_PUBLIC_CAMP_NAME || "Girls Camp";
const EXAMPLE_SQUAD = "AMBER";

export default function GirlLogin() {
  const [state, formAction, pending] = useActionState<LoginResult | null, FormData>(
    submitSquadName,
    null
  );
  const [code, setCode] = useState("");
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Secret admin access: 5 quick taps on the wordmark within 3 seconds
  // navigates to /admin/login. Keeps the public login surface clean while
  // letting staff get in without typing the URL.
  const tapTimes = useRef<number[]>([]);
  function tapWordmark() {
    const now = Date.now();
    tapTimes.current = [...tapTimes.current.filter((t) => now - t < 3000), now];
    if (tapTimes.current.length >= 5) {
      tapTimes.current = [];
      window.location.href = "/admin/login";
    }
  }

  // Trigger the shake animation when the server returns an error.
  useEffect(() => {
    if (state && "error" in state) {
      setShake(true);
      const t = window.setTimeout(() => setShake(false), 480);
      return () => window.clearTimeout(t);
    }
  }, [state]);

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    // Auto-uppercase, allow letters/digits/dash (some squads may use codes
    // like AMBER-01 in the future), cap at 20 chars.
    const v = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
    setCode(v);
  }

  function fillExample() {
    setCode(EXAMPLE_SQUAD);
    inputRef.current?.focus();
  }

  const nameParts = CAMP_NAME.split(" ");
  const namePrimary = nameParts.slice(0, -1).join(" ");
  const nameAccent = nameParts[nameParts.length - 1];

  return (
    <div className="entry-shell">
      {/* Corner decorations */}
      <div className="entry-corner tl">
        <span className="dot dot-y" />
        <span className="dot dot-p" />
      </div>
      <div className="entry-corner tr">
        <span className="dot dot-m" />
      </div>
      <div className="entry-corner bl">
        <span className="dot dot-c" />
      </div>
      <div className="entry-corner br">
        <span className="dot dot-y" />
        <span className="dot dot-m" />
      </div>

      <div className="entry-card">
        <div
          className="entry-wordmark"
          onClick={tapWordmark}
          style={{
            cursor: "default",
            userSelect: "none",
            display: "flex",
            justifyContent: "center",
            marginBottom: 28,
          }}
        >
          <GirlsCampLogo color="var(--pink-cherry)" size="md" />
        </div>

        <div className="entry-greet">
          <p className="entry-pre">welcome to camp</p>
          <h1 className="entry-title">
            What&apos;s your <i>squad?</i>
          </h1>
          <p className="entry-hint">
            Look at the <b>card on your table</b>. Your squad lead has it.
          </p>
        </div>

        <form action={formAction} className="entry-form">
          <div className={`code-input-wrap ${shake ? "is-shake" : ""}`}>
            <input
              ref={inputRef}
              id="squadName"
              name="squadName"
              type="text"
              required
              className="code-input"
              value={code}
              onChange={onChange}
              placeholder={EXAMPLE_SQUAD}
              spellCheck={false}
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              autoFocus
              aria-label="Squad name"
            />
          </div>

          {state && "error" in state && (
            <p
              role="alert"
              style={{
                fontFamily: "var(--font-hand)",
                fontSize: 14,
                color: "var(--coral-dark)",
                textAlign: "center",
                margin: 0,
              }}
            >
              {state.error}
            </p>
          )}

          <button
            type="submit"
            className="entry-cta"
            disabled={pending || code.length < 2}
          >
            <span>{pending ? "Finding your squad..." : "Find my squad"}</span>
            {!pending && <span className="arrow">→</span>}
          </button>
        </form>

        <div className="entry-meta">
          <button className="entry-eg" type="button" onClick={fillExample}>
            see an example
          </button>
          <span className="entry-meta-sep">·</span>
          <span className="entry-meta-help">
            don&apos;t know it? ask your <b>squad lead</b>
          </span>
        </div>

        {/* Admin access is hidden — staff get in via 5 taps on the wordmark. */}
      </div>
    </div>
  );
}
