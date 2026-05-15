"use client";

import { logout } from "@/lib/auth-actions";

type Variant = "light" | "dark";

type Props = {
  /**
   * "light" (default) — white text, sits on coral/charcoal bars (girl shell).
   * "dark" — charcoal pill button, sits on white/cream surfaces (admin).
   */
  variant?: Variant;
};

export function LogoutButton({ variant = "light" }: Props) {
  if (variant === "dark") {
    return (
      <form action={logout}>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-[100px] border-2 border-[var(--charcoal)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--charcoal)] shadow-[2px_2px_0_var(--charcoal)] transition-all duration-150 hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0_var(--charcoal)]"
        >
          Log out
        </button>
      </form>
    );
  }

  return (
    <form action={logout}>
      <button
        type="submit"
        className="text-xs font-medium text-white/80 hover:text-white underline underline-offset-4"
      >
        Log out
      </button>
    </form>
  );
}
