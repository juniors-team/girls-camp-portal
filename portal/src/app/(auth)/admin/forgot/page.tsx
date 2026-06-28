"use client";

import { useActionState } from "react";
import {
  resetAdminPasswordWithCode,
  type ResetResult,
} from "@/lib/auth-actions";

export default function AdminForgotPassword() {
  const [state, formAction, pending] = useActionState<ResetResult | null, FormData>(
    resetAdminPasswordWithCode,
    null
  );

  const done = state && "ok" in state;

  return (
    <main className="min-h-dvh flex items-center justify-center bg-stone-100 p-4">
      <div className="w-full max-w-sm bg-white rounded-lg border border-stone-200 p-8">
        <h1 className="text-xl font-semibold text-stone-900">Reset admin password</h1>
        <p className="text-sm text-stone-500 mt-1">
          Enter your email, your recovery code, and a new password.
        </p>

        {done ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">
              {state.message}
            </p>
            <a
              href="/admin/login"
              className="block w-full text-center rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 transition"
            >
              Go to sign in
            </a>
          </div>
        ) : (
          <form action={formAction} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="username"
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
              />
            </div>

            <div>
              <label htmlFor="recoveryCode" className="block text-sm font-medium text-stone-700 mb-1">
                Recovery code
              </label>
              <input
                id="recoveryCode"
                name="recoveryCode"
                type="text"
                required
                autoComplete="off"
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
              />
            </div>

            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-stone-700 mb-1">
                New password
              </label>
              <input
                id="newPassword"
                name="newPassword"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-stone-700 mb-1">
                Confirm new password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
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
              {pending ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}

        <p className="text-xs text-stone-400 mt-6 text-center">
          Remembered it?{" "}
          <a href="/admin/login" className="underline hover:text-stone-600">
            Back to sign in
          </a>
        </p>
      </div>
    </main>
  );
}
