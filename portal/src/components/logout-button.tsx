"use client";

import { logout } from "@/lib/auth-actions";

export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="text-xs text-stone-500 hover:text-stone-900 transition"
      >
        Log out
      </button>
    </form>
  );
}
