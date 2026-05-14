"use client";

import { useActionState } from "react";
import { submitSquadName, type LoginResult } from "@/lib/auth-actions";
import { PillButton } from "@/components/pill-button";

const CAMP_NAME = process.env.NEXT_PUBLIC_CAMP_NAME || "Founders Club";

export default function GirlLogin() {
  const [state, formAction, pending] = useActionState<LoginResult | null, FormData>(
    submitSquadName,
    null
  );

  // Italicize the final word of the camp name as a coral accent.
  const nameParts = CAMP_NAME.split(" ");
  const primary = nameParts.slice(0, -1).join(" ");
  const accent = nameParts[nameParts.length - 1];

  return (
    <main className="min-h-dvh flex items-center justify-center bg-[var(--pink-soft)] p-4 relative overflow-hidden">
      {/* Decorative circles behind card */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-10 size-[180px] rounded-full bg-[var(--yellow)] opacity-60"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-12 -left-8 size-[150px] rounded-full bg-[var(--coral)] opacity-50"
      />

      <div className="relative z-10 w-full max-w-[420px] bg-[var(--cream)] border-2 border-[var(--charcoal)] rounded-3xl px-9 py-12 shadow-[8px_8px_0_var(--charcoal)]">
        {/* Mascot — the Rayda mark */}
        <div
          aria-hidden
          className="mx-auto mb-4 size-16 rounded-full bg-[var(--yellow)] border-2 border-[var(--charcoal)] flex items-center justify-center font-display text-[32px] font-semibold text-[var(--coral-dark)]"
        >
          R
        </div>

        {/* Wordmark */}
        <h1 className="text-center font-display text-[44px] font-medium leading-none tracking-tight text-[var(--charcoal)]">
          {primary ? `${primary} ` : ""}
          <span className="italic text-[var(--coral)]">{accent}</span>
        </h1>

        <p className="mt-3 text-center text-sm text-[var(--brown)]">
          Hey founder. What squad are you in?
        </p>

        <form action={formAction} className="mt-8 space-y-4">
          <div>
            <label
              htmlFor="squadName"
              className="block mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--brown)]"
            >
              Your squad
            </label>
            <input
              id="squadName"
              name="squadName"
              type="text"
              required
              placeholder="Amber"
              autoComplete="off"
              autoCapitalize="words"
              autoFocus
              className="w-full bg-white border-2 border-[var(--charcoal)] rounded-[14px] px-4 py-4 text-center text-[22px] font-medium tracking-[0.04em] text-[var(--charcoal)] placeholder:text-[var(--charcoal)]/30 outline-none focus:ring-2 focus:ring-[var(--coral)]"
            />
            <p className="mt-2 text-xs text-[var(--brown)]">
              Your squad name is on your card. Then you&apos;ll tap your name.
            </p>
          </div>

          {state && "error" in state && (
            <p className="text-sm font-medium text-[var(--coral-dark)]">{state.error}</p>
          )}

          <PillButton
            type="submit"
            disabled={pending}
            variant="primary"
            size="lg"
            className="w-full"
          >
            {pending ? "Finding your squad..." : "Next →"}
          </PillButton>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--brown)]">
          Squad lead?{" "}
          <a href="/admin/login" className="font-medium text-[var(--coral)] underline">
            Admin login
          </a>
        </p>
      </div>
    </main>
  );
}
