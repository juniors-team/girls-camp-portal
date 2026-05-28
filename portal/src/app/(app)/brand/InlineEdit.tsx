"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { editBrandFieldsAction } from "./actions";

type Props = {
  /** Which Brand column to write to. */
  field: "name" | "description" | "targetAudience" | "brandStory" | "tagline";
  /** Current value (from server). */
  initial: string;
  /** Display variant — affects font size + input type. */
  variant?: "headline" | "body";
  /** Placeholder when empty. */
  placeholder?: string;
  /** Optional max length hint shown on edit. */
  maxLength?: number;
};

/**
 * Inline editor for one Brand field. Renders read-only text by default;
 * clicking ✎ swaps to a textarea/input. Save writes via server action.
 *
 * Optimistic — updates local state on save success so the UI doesn't
 * need a full page refresh.
 */
export function InlineEdit({
  field,
  initial,
  variant = "body",
  placeholder = "",
  maxLength = variant === "headline" ? 40 : 500,
}: Props) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isHeadline = variant === "headline";

  function save() {
    setError(null);
    const trimmed = draft.trim();
    if (!trimmed) {
      setError("Can't be empty.");
      return;
    }
    if (trimmed === value) {
      setEditing(false);
      return;
    }
    startTransition(async () => {
      const result = await editBrandFieldsAction({ [field]: trimmed });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setValue(trimmed);
      setEditing(false);
      router.refresh();
    });
  }

  function cancel() {
    setDraft(value);
    setError(null);
    setEditing(false);
  }

  if (!editing) {
    return (
      <span className="inline-flex items-baseline gap-2 group flex-wrap">
        {value ? (
          isHeadline ? (
            <span className="italic">{value}</span>
          ) : (
            <span>{value}</span>
          )
        ) : (
          <span
            className={
              isHeadline
                ? "text-[var(--charcoal)]/40 italic"
                : "text-[var(--charcoal)]/40 italic text-sm"
            }
          >
            {placeholder || "—"}
          </span>
        )}
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit ${field}`}
          className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--pink-cherry)] opacity-60 group-hover:opacity-100 hover:underline underline-offset-4 transition-opacity"
        >
          ✎ Edit
        </button>
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {isHeadline ? (
        <input
          type="text"
          value={draft}
          maxLength={maxLength}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") cancel();
          }}
          placeholder={placeholder}
          className="w-full font-display italic text-3xl sm:text-5xl font-medium leading-tight text-[var(--charcoal)] bg-white border-2 border-[var(--pink-cherry)] rounded-2xl px-3 py-2 outline-none"
          style={{ boxShadow: "var(--shadow-bubble)" }}
        />
      ) : (
        <textarea
          value={draft}
          maxLength={maxLength}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
            if (e.key === "Escape") cancel();
          }}
          placeholder={placeholder}
          rows={4}
          className="w-full text-sm leading-relaxed text-[var(--charcoal)] bg-white border-2 border-[var(--pink-cherry)] rounded-2xl px-3 py-2 outline-none resize-vertical min-h-[80px]"
          style={{ boxShadow: "var(--shadow-bubble)" }}
        />
      )}

      {error && (
        <p role="alert" className="text-xs font-semibold text-[var(--pink-berry)]">
          {error}
        </p>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="v3-glossy"
          style={{ padding: "8px 16px", fontSize: 12 }}
        >
          {pending ? "Saving…" : "✓ Save"}
        </button>
        <button
          type="button"
          onClick={cancel}
          className="v3-soft-btn"
          style={{ padding: "7px 14px", fontSize: 12 }}
        >
          Cancel
        </button>
        <span className="text-[10px] text-[var(--brown)] ml-auto">
          {draft.length} / {maxLength}
        </span>
      </div>
    </div>
  );
}
