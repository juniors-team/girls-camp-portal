"use client";

/**
 * Tiny autosave indicator — the "save section" that reassures a girl her
 * work is safe. Soft V3 styling (pink, rounded, no hard borders). Drop it
 * near any autosaving form.
 *
 *   const [saveState, setSaveState] = useState<SaveState>("idle");
 *   ...debounced autosave sets "saving" then "saved"...
 *   <SaveStatus state={saveState} />
 */
export type SaveState = "idle" | "saving" | "saved" | "error";

export function SaveStatus({
  state,
  className,
}: {
  state: SaveState;
  className?: string;
}) {
  const label =
    state === "saving"
      ? "Saving…"
      : state === "saved"
      ? "Saved — safe to refresh"
      : state === "error"
      ? "Couldn't save — check your connection"
      : "Autosaves as you go";

  const dot =
    state === "saving" ? "◌" : state === "error" ? "!" : "✓";

  return (
    <span
      className={`save-status save-status--${state}${className ? ` ${className}` : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="save-status-dot" aria-hidden>
        {dot}
      </span>
      {label}
    </span>
  );
}
