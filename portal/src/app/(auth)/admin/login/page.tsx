"use client";

import { useActionState } from "react";
import { loginAdmin, type LoginResult } from "@/lib/auth-actions";

export default function AdminLogin() {
  const [state, formAction, pending] = useActionState<LoginResult | null, FormData>(
    loginAdmin,
    null
  );

  return (
    <main className="min-h-dvh flex items-center justify-center bg-stone-100 p-4">
      <div className="w-full max-w-sm bg-white rounded-lg border border-stone-200 p-8">
        <h1 className="text-xl font-semibold text-stone-900">Admin / Squad Lead Login</h1>
        <p className="text-sm text-stone-500 mt-1">Girls Camp Portal</p>

        <form action={formAction} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
              Email or username
            </label>
            <input
              id="email"
              name="email"
              type="text"
              required
              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-stone-700 mb-1">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
            />
          </div>

          {state && "error" in state && (
            <p className="text-sm text-red-600">{state.error}</p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 transition"
          >
            {pending ? "Signing in..." : "Sign in"}
          </button>

          <p className="text-right">
            <a
              href="/admin/forgot"
              className="text-xs text-stone-500 underline hover:text-stone-800"
            >
              Forgot password?
            </a>
          </p>
        </form>

        <p className="text-xs text-stone-400 mt-6 text-center">
          Girl? <a href="/login" className="underline hover:text-stone-600">Use your squad code instead</a>
        </p>
      </div>
    </main>
  );
}
