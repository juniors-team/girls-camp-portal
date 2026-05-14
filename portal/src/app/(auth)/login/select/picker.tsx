"use client";

import { useActionState, useState } from "react";
import { selectGirl, type LoginResult } from "@/lib/auth-actions";
import "../entry.css";

type GirlCard = {
  id: string;
  firstName: string;
  age: number;
  displayId: number;
};

type Props = {
  girls: GirlCard[];
  squadName: string;
};

/**
 * Pick Your Name — roster of ~15 girls for the squad on screen 1.
 * Each name is a form submit button carrying the girl's id.
 */
export function GirlPicker({ girls, squadName }: Props) {
  const [state, formAction, pending] = useActionState<LoginResult | null, FormData>(
    selectGirl,
    null
  );
  // Local state to flash the picked card immediately on tap, before the
  // server action returns.
  const [pickedId, setPickedId] = useState<string | null>(null);

  return (
    <div className="entry-shell">
      {/* Corner decorations — match Squad Code */}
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

      <div className="roster-card">
        {/* Header — back link + squad pill */}
        <div className="roster-head">
          <a className="roster-back" href="/login">
            ← change squad
          </a>
          <div className="roster-squad-pill">
            <span className="roster-squad-tag">your squad</span>
            <span className="roster-squad-code">{squadName.toUpperCase()}</span>
          </div>
        </div>

        {/* Greeting */}
        <div className="roster-greet">
          <p className="roster-pre">
            Squad <i>{squadName.toLowerCase()}</i>
          </p>
          <h1 className="roster-title">
            Find your <i>name</i>.
          </h1>
          <p className="roster-sub">
            <b>
              {girls.length} founder{girls.length === 1 ? "" : "s"}
            </b>{" "}
            on this squad. Tap yours.
          </p>
        </div>

        {state && "error" in state && (
          <p
            role="alert"
            style={{
              fontFamily: "var(--font-hand)",
              fontSize: 14,
              color: "var(--coral-dark)",
              textAlign: "center",
              margin: "0 0 12px",
            }}
          >
            {state.error}
          </p>
        )}

        {/* Roster sheet */}
        <form action={formAction} className="roster-sheet" role="list">
          {girls.map((g) => {
            const isPicked = pickedId === g.id;
            return (
              <button
                key={g.id}
                type="submit"
                name="girlId"
                value={g.id}
                role="listitem"
                disabled={pending}
                onClick={() => setPickedId(g.id)}
                className={`name-row ${isPicked ? "is-picked" : ""}`}
                aria-label={`Log in as ${g.firstName}`}
              >
                <span className="name-id">
                  {String(g.displayId).padStart(3, "0")}
                </span>
                <span className="name-label">{g.firstName}</span>
                <span className="name-tick" aria-hidden>
                  {isPicked ? "✓" : "→"}
                </span>
              </button>
            );
          })}
        </form>

        <p className="roster-foot">
          Not here? Tell your <i>squad lead</i> — they&apos;ll add you in 30 seconds.
        </p>
      </div>
    </div>
  );
}
