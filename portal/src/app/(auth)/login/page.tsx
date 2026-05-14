"use client";

import { useActionState } from "react";
import { loginGirl, type LoginResult } from "@/lib/auth-actions";

export default function GirlLogin() {
  const [state, formAction, pending] = useActionState<LoginResult | null, FormData>(
    loginGirl,
    null
  );

  return (
    <main className="min-h-dvh flex items-center justify-center bg-stone-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm p-8">
        <h1 className="font-display text-2xl font-semibold text-stone-900">
          {process.env.NEXT_PUBLIC_CAMP_NAME || "Founders Club"}
        </h1>
        <p className="text-stone-500 mt-1">
          Hey founder. Type your ID to start.
        </p>

        <form action={formAction} className="mt-8 space-y-4">
          <div>
            <label
              htmlFor="displayId"
              className="block text-sm font-medium text-stone-700 mb-1"
            >
              Your ID
            </label>
            <input
              id="displayId"
              name="displayId"
              type="text"
              inputMode="numeric"
              required
              placeholder="045"
              autoComplete="off"
              autoFocus
              className="w-full rounded-lg border border-stone-300 px-3 py-3 text-lg tracking-wider text-center focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
            />
            <p className="mt-1 text-xs text-stone-500">
              Your ID is on your squad card. 1-3 digits.
            </p>
          </div>

          {state && "error" in state && (
            <p className="text-sm text-red-600">{state.error}</p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-stone-900 px-4 py-3 text-base font-medium text-white hover:bg-stone-800 disabled:opacity-50 transition"
          >
            {pending ? "Letting you in..." : "Let's go →"}
          </button>
        </form>

        <p className="text-xs text-stone-400 mt-8 text-center">
          Squad lead?{" "}
          <a href="/admin/login" className="underline hover:text-stone-600">
            Admin login
          </a>
        </p>
      </div>
    </main>
  );
}
