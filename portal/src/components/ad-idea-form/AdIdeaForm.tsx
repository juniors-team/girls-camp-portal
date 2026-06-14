"use client";

/**
 * AdIdeaForm — Day 6 Step 1. The 4 marketing concepts every ad answers,
 * as 4 taps: who it's for · what feeling · one message · the action.
 *
 * Controlled: the parent owns the AdIdea state and debounce-saves on change.
 */

import {
  AD_IDEA_FIELDS,
  type AdIdea,
  MAX_AUDIENCE_LEN,
  MAX_MESSAGE_LEN,
  MAX_CONCEPT_LEN,
} from "@/lib/day-6-types";
import "./ad-idea-form.css";

type Props = {
  idea: AdIdea;
  /** Feeling chips — her brand feelings first, then the shared catalog. */
  feelingChoices: string[];
  /** Action chips, with the brand-kind suggestion surfaced first. */
  actionChoices: string[];
  disabled?: boolean;
  onChange: (next: AdIdea) => void;
};

export function AdIdeaForm({
  idea,
  feelingChoices,
  actionChoices,
  disabled,
  onChange,
}: Props) {
  function set<K extends keyof AdIdea>(key: K, value: AdIdea[K]) {
    if (disabled) return;
    onChange({ ...idea, [key]: value });
  }

  const audienceField = AD_IDEA_FIELDS[0];
  const feelingField = AD_IDEA_FIELDS[1];
  const messageField = AD_IDEA_FIELDS[2];
  const actionField = AD_IDEA_FIELDS[3];

  return (
    <div className="aif">
      {/* 0 · Optional — her own written ad idea */}
      <div className="aif-field aif-concept-field">
        <label className="aif-label" htmlFor="aif-concept">
          Your own ad idea <span className="aif-optional">(optional)</span>
        </label>
        <p className="aif-help">
          Already picture your 15-second ad? Write it here in your own words —
          AI will build the storyboard around your idea.
        </p>
        <textarea
          id="aif-concept"
          className="aif-textarea"
          value={idea.concept}
          onChange={(e) => set("concept", e.target.value.slice(0, MAX_CONCEPT_LEN))}
          placeholder="e.g. A girl can't find skincare made for her age — then she finds mine, smiles, and the bottle glows."
          rows={3}
          maxLength={MAX_CONCEPT_LEN}
          disabled={disabled}
        />
        <span className="aif-count">
          {idea.concept.length}/{MAX_CONCEPT_LEN}
        </span>
      </div>

      {/* 1 · Audience */}
      <div className="aif-field">
        <label className="aif-label" htmlFor="aif-audience">
          <span className="aif-n">1</span> {audienceField.question}
        </label>
        <p className="aif-help">{audienceField.helper}</p>
        <input
          id="aif-audience"
          className="aif-input"
          value={idea.audience}
          onChange={(e) => set("audience", e.target.value.slice(0, MAX_AUDIENCE_LEN))}
          placeholder="A 10-year-old who loves making things"
          maxLength={MAX_AUDIENCE_LEN}
          disabled={disabled}
        />
      </div>

      {/* 2 · Feeling */}
      <div className="aif-field">
        <span className="aif-label">
          <span className="aif-n">2</span> {feelingField.question}
        </span>
        <p className="aif-help">{feelingField.helper}</p>
        <div className="aif-chips" role="group" aria-label="Pick one feeling">
          {feelingChoices.map((f) => {
            const active = idea.feeling.trim().toLowerCase() === f.toLowerCase();
            return (
              <button
                key={f}
                type="button"
                className={`aif-chip${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => set("feeling", f)}
                disabled={disabled}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 · Message */}
      <div className="aif-field">
        <label className="aif-label" htmlFor="aif-message">
          <span className="aif-n">3</span> {messageField.question}
        </label>
        <p className="aif-help">{messageField.helper}</p>
        <input
          id="aif-message"
          className="aif-input"
          value={idea.message}
          onChange={(e) => set("message", e.target.value.slice(0, MAX_MESSAGE_LEN))}
          placeholder="Made by a kid who couldn't find one she liked"
          maxLength={MAX_MESSAGE_LEN}
          disabled={disabled}
        />
        <span className="aif-count">
          {idea.message.length}/{MAX_MESSAGE_LEN}
        </span>
      </div>

      {/* 4 · Action */}
      <div className="aif-field">
        <span className="aif-label">
          <span className="aif-n">4</span> {actionField.question}
        </span>
        <p className="aif-help">{actionField.helper}</p>
        <div className="aif-chips" role="group" aria-label="Pick one action">
          {actionChoices.map((a) => {
            const active = idea.action.trim().toLowerCase() === a.toLowerCase();
            return (
              <button
                key={a}
                type="button"
                className={`aif-chip${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => set("action", a)}
                disabled={disabled}
              >
                {a}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
