"use client";

import type {
  LogoConfig,
  LogoShape,
  LogoFontStyle,
  LogoContentType,
} from "@/lib/day-2-types";
import "./logo-config.css";

type Props = {
  value: LogoConfig;
  onChange: (next: LogoConfig) => void;
  disabled?: boolean;
};

const SHAPES: Array<{ value: LogoShape; label: string; emoji: string }> = [
  { value: "circle",   label: "Circle",   emoji: "⭕" },
  { value: "square",   label: "Square",   emoji: "🟧" },
  { value: "badge",    label: "Badge",    emoji: "🎖" },
  { value: "abstract", label: "Abstract", emoji: "💫" },
  { value: "none",     label: "None",     emoji: "—" },
];

const FONTS: Array<{ value: LogoFontStyle; label: string }> = [
  { value: "serif",       label: "Serif" },
  { value: "sans",        label: "Sans" },
  { value: "script",      label: "Script" },
  { value: "mono",        label: "Mono" },
  { value: "hand-drawn",  label: "Hand-drawn" },
];

const CONTENT_TYPES: Array<{
  value: LogoContentType;
  label: string;
  helper: string;
}> = [
  { value: "initial", label: "Initial only", helper: "Just the first letter, big and styled" },
  { value: "word",    label: "Word only",    helper: "Brand name styled as the whole logo" },
  { value: "image",   label: "Image only",   helper: "Pure icon, no text" },
  { value: "combo",   label: "Combo",        helper: "Image + word together" },
];

export function LogoConfigBuilder({ value, onChange, disabled = false }: Props) {
  const needsText =
    value.contentType === "initial" ||
    value.contentType === "word" ||
    value.contentType === "combo";

  function update<K extends keyof LogoConfig>(key: K, v: LogoConfig[K]) {
    onChange({ ...value, [key]: v });
  }

  return (
    <div className="lc-shell">
      {/* Shape */}
      <div className="lc-block">
        <label className="lc-label">Shape</label>
        <div className="lc-chips">
          {SHAPES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={value.shape === s.value}
              disabled={disabled}
              className={`lc-chip${value.shape === s.value ? " is-picked" : ""}`}
              onClick={() => update("shape", s.value)}
            >
              <span aria-hidden>{s.emoji}</span> {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Includes image? */}
      <div className="lc-block">
        <label className="lc-label">Includes an image?</label>
        <div className="lc-chips">
          <button
            type="button"
            role="radio"
            aria-checked={value.includesImage}
            disabled={disabled}
            className={`lc-chip${value.includesImage ? " is-picked" : ""}`}
            onClick={() => update("includesImage", true)}
          >
            Yes
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={!value.includesImage}
            disabled={disabled}
            className={`lc-chip${!value.includesImage ? " is-picked" : ""}`}
            onClick={() => update("includesImage", false)}
          >
            No
          </button>
        </div>
        {value.includesImage && (
          <input
            type="text"
            className="lc-text-input"
            placeholder="Describe the image — e.g. a sleepy moon"
            value={value.imageDescription}
            onChange={(e) => update("imageDescription", e.target.value)}
            disabled={disabled}
            maxLength={140}
          />
        )}
      </div>

      {/* Font style */}
      <div className="lc-block">
        <label className="lc-label">Font style</label>
        <div className="lc-chips">
          {FONTS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={value.fontStyle === f.value}
              disabled={disabled}
              className={`lc-chip lc-chip--font-${f.value}${value.fontStyle === f.value ? " is-picked" : ""}`}
              onClick={() => update("fontStyle", f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content type */}
      <div className="lc-block">
        <label className="lc-label">Logo type</label>
        <div className="lc-radio-stack">
          {CONTENT_TYPES.map((c) => (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={value.contentType === c.value}
              disabled={disabled}
              className={`lc-radio${value.contentType === c.value ? " is-picked" : ""}`}
              onClick={() => update("contentType", c.value)}
            >
              <div className="lc-radio-dot" aria-hidden />
              <div>
                <span className="lc-radio-label">{c.label}</span>
                <span className="lc-radio-helper">{c.helper}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Logo text input — visible only when content type needs text */}
      {needsText && (
        <div className="lc-block">
          <label className="lc-label" htmlFor="lc-text">
            What does the logo say?
          </label>
          <input
            id="lc-text"
            type="text"
            className="lc-text-input"
            placeholder={
              value.contentType === "initial"
                ? "Just one letter"
                : "Your brand name (or short version)"
            }
            value={value.logoText}
            onChange={(e) => update("logoText", e.target.value)}
            maxLength={value.contentType === "initial" ? 1 : 40}
            disabled={disabled}
          />
        </div>
      )}
    </div>
  );
}
