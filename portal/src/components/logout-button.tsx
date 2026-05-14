"use client";

import { logout } from "@/lib/auth-actions";

export function LogoutButton() {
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
