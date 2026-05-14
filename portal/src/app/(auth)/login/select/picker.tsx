"use client";

import { useActionState } from "react";
import { selectGirl, type LoginResult } from "@/lib/auth-actions";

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
 * Client picker — one form, one submit button per girl. The button's
 * name/value pair (`girlId={girl.id}`) is what the server action reads.
 */
export function GirlPicker({ girls }: Props) {
  const [state, formAction, pending] = useActionState<LoginResult | null, FormData>(
    selectGirl,
    null
  );

  return (
    <form action={formAction}>
      {state && "error" in state && (
        <p className="mb-4 text-center text-sm font-medium text-[var(--coral-dark)]">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        {girls.map((g) => (
          <button
            key={g.id}
            type="submit"
            name="girlId"
            value={g.id}
            disabled={pending}
            aria-label={`Log in as ${g.firstName}`}
            className={[
              "group relative",
              "bg-white border-2 border-[var(--charcoal)] rounded-2xl",
              "p-4 text-left cursor-pointer",
              "shadow-[3px_3px_0_var(--charcoal)]",
              "transition-all duration-150",
              "hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_var(--charcoal)]",
              "active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_var(--charcoal)]",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--coral)]",
            ].join(" ")}
          >
            <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--coral)]">
              ID {String(g.displayId).padStart(3, "0")}
            </span>
            <span className="block font-display text-xl font-medium leading-tight mt-0.5 text-[var(--charcoal)]">
              {g.firstName}
            </span>
            <span className="block text-xs text-[var(--brown)] mt-0.5">
              Age {g.age}
            </span>
          </button>
        ))}
      </div>
    </form>
  );
}
