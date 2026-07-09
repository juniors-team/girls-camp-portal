"use client";

import "./hex-palette.css";

type Palette = {
  main: string;
  accent1: string;
  accent2: string;
};

type Props = {
  value: Palette;
  onChange: (next: Palette) => void;
  disabled?: boolean;
};

const HEX_RE = /^#?[0-9a-fA-F]{6}$/;

function normalize(raw: string): string {
  const v = raw.trim().replace(/^#/, "").toUpperCase();
  return v ? `#${v}` : "";
}

function isValid(v: string): boolean {
  return HEX_RE.test(v.trim());
}

const SLOTS: Array<{ key: keyof Palette; label: string; placeholder: string }> = [
  { key: "main",    label: "Main",    placeholder: "#FF8494" },
  { key: "accent1", label: "Accent 1", placeholder: "#FCED9A" },
  { key: "accent2", label: "Accent 2", placeholder: "#A7CAFF" },
];

/**
 * HexPaletteInput — 3 hex input fields with rounded color squares
 * showing the picked color. No native color picker; the girl is
 * expected to paste hex codes from coolors.co.
 */
export function HexPaletteInput({ value, onChange, disabled = false }: Props) {
  function update(key: keyof Palette, raw: string) {
    // Keep a leading "#" on any non-empty value so the stored hex is valid
    // CSS. coolors.co copies hex without "#"; without this the saved value
    // (e.g. "FF8494") renders as transparent everywhere it's used.
    const digits = raw.replace(/^#/, "").toUpperCase();
    onChange({ ...value, [key]: digits ? `#${digits}` : "" });
  }

  return (
    <div className="hp-shell">
      {SLOTS.map(({ key, label, placeholder }) => {
        const current = value[key] ?? "";
        const valid = isValid(current);
        const normalized = valid ? normalize(current) : "";
        return (
          <div key={key} className="hp-row">
            <div
              className="hp-swatch"
              style={{
                background: normalized || "transparent",
                borderColor: normalized
                  ? "rgba(42, 36, 34, 0.2)"
                  : "rgba(229, 74, 98, 0.25)",
              }}
              aria-label={`${label} color swatch`}
            >
              {!normalized && <span className="hp-swatch-empty">?</span>}
            </div>
            <div className="hp-input-wrap">
              <label className="hp-label" htmlFor={`hp-${key}`}>
                {label}
              </label>
              <input
                id={`hp-${key}`}
                type="text"
                className={`hp-input${current && !valid ? " is-invalid" : ""}`}
                value={current}
                onChange={(e) => update(key, e.target.value)}
                placeholder={placeholder}
                maxLength={7}
                spellCheck={false}
                disabled={disabled}
                aria-invalid={Boolean(current && !valid)}
              />
              {current && !valid && (
                <p className="hp-err" role="alert">
                  Use a 6-char hex like #FF8494
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function paletteIsComplete(value: Palette): boolean {
  return isValid(value.main) && isValid(value.accent1) && isValid(value.accent2);
}
