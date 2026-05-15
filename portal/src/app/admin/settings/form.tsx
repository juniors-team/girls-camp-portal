"use client";

import { useActionState, useRef, useEffect } from "react";
import {
  changeAdminPasswordAction,
  type ChangePasswordResult,
} from "./actions";

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState<
    ChangePasswordResult | null,
    FormData
  >(changeAdminPasswordAction, null);

  const formRef = useRef<HTMLFormElement | null>(null);

  // Clear the form once a password change succeeds so the fields don't
  // persist visible plaintext.
  useEffect(() => {
    if (state && "ok" in state) {
      formRef.current?.reset();
    }
  }, [state]);

  const isError = state && "error" in state;
  const isOk = state && "ok" in state;

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-4 max-w-md"
      autoComplete="off"
    >
      {isError && (
        <p
          role="alert"
          className="rounded-lg border-2 border-red-700 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {(state as { error: string }).error}
        </p>
      )}
      {isOk && (
        <p
          role="status"
          className="rounded-lg border-2 border-emerald-700 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {(state as { ok: true; message: string }).message}
        </p>
      )}

      <div>
        <label
          htmlFor="currentPassword"
          className="block text-xs font-bold uppercase tracking-[0.1em] text-stone-600 mb-1"
        >
          Current password
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-lg border-2 border-stone-300 px-3 py-2 text-base focus:border-stone-900 focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="newPassword"
          className="block text-xs font-bold uppercase tracking-[0.1em] text-stone-600 mb-1"
        >
          New password
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-lg border-2 border-stone-300 px-3 py-2 text-base focus:border-stone-900 focus:outline-none"
        />
        <p className="mt-1 text-xs text-stone-500">At least 8 characters.</p>
      </div>

      <div>
        <label
          htmlFor="confirmPassword"
          className="block text-xs font-bold uppercase tracking-[0.1em] text-stone-600 mb-1"
        >
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-lg border-2 border-stone-300 px-3 py-2 text-base focus:border-stone-900 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center rounded-full bg-stone-900 text-white text-sm font-semibold px-4 py-2 hover:bg-stone-800 disabled:opacity-50 transition"
      >
        {pending ? "Updating..." : "Update password"}
      </button>
    </form>
  );
}
