"use client";

import { useActionState, useState } from "react";
import {
  renameGirlAction,
  deleteGirlAction,
  moveGirlToSquadAction,
  type RenameGirlResult,
  type MoveGirlResult,
} from "./actions";

type SquadOption = { id: string; name: string };

export function GirlAdminControls({
  girlId,
  firstName,
  lastName,
  fullName,
  currentSquadId,
  currentSquadName,
  squadOptions,
}: {
  girlId: string;
  firstName: string;
  lastName: string | null;
  fullName: string;
  currentSquadId: string;
  currentSquadName: string;
  squadOptions: SquadOption[];
}) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [state, formAction, pending] = useActionState<
    RenameGirlResult | null,
    FormData
  >(async (prev, formData) => {
    const result = await renameGirlAction(prev, formData);
    // Close the editor on success — done in the action, not an effect.
    if (result && "ok" in result) setEditing(false);
    return result;
  }, null);

  const [moveState, moveAction, movePending] = useActionState<
    MoveGirlResult | null,
    FormData
  >(moveGirlToSquadAction, null);

  const otherSquads = squadOptions.filter((s) => s.id !== currentSquadId);

  return (
    <section className="bg-white rounded-lg border border-stone-200 p-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-lg font-semibold">Manage</h2>
          <p className="mt-1 text-sm text-stone-500">
            Edit her name or remove her from the roster.
          </p>
        </div>
        {!editing && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center rounded-full border border-stone-300 bg-white text-sm font-semibold px-4 py-2 hover:bg-stone-50 transition"
            >
              Edit name
            </button>
            {!confirmingDelete && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center rounded-full border border-red-300 bg-white text-sm font-semibold text-red-700 px-4 py-2 hover:bg-red-50 transition"
              >
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {state && "ok" in state && !editing && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {state.message}
        </p>
      )}

      {editing && (
        <form action={formAction} className="mt-4 space-y-4 max-w-md">
          <input type="hidden" name="girlId" value={girlId} />

          {state && "error" in state && (
            <p
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {state.error}
            </p>
          )}

          <div>
            <label
              htmlFor="firstName"
              className="block text-xs font-bold uppercase tracking-[0.1em] text-stone-600 mb-1"
            >
              First name
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              required
              defaultValue={firstName}
              maxLength={60}
              className="w-full rounded-lg border-2 border-stone-300 px-3 py-2 text-base focus:border-stone-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="lastName"
              className="block text-xs font-bold uppercase tracking-[0.1em] text-stone-600 mb-1"
            >
              Last name{" "}
              <span className="font-normal normal-case text-stone-400">
                (optional)
              </span>
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              defaultValue={lastName ?? ""}
              maxLength={60}
              className="w-full rounded-lg border-2 border-stone-300 px-3 py-2 text-base focus:border-stone-900 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center rounded-full bg-stone-900 text-white text-sm font-semibold px-4 py-2 hover:bg-stone-800 disabled:opacity-50 transition"
            >
              {pending ? "Saving..." : "Save name"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={pending}
              className="inline-flex items-center rounded-full border border-stone-300 bg-white text-sm font-semibold px-4 py-2 hover:bg-stone-50 disabled:opacity-50 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!editing && (
        <div className="mt-6 border-t border-stone-200 pt-5">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-stone-600">
            Move to a different squad
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Currently in{" "}
            <span className="font-semibold text-stone-700">
              {currentSquadName}
            </span>
            . Her login ID stays the same — only her squad and slot code change.
          </p>

          {otherSquads.length === 0 ? (
            <p className="mt-3 text-sm italic text-stone-500">
              No other squads in this period to move her to.
            </p>
          ) : (
            <form
              action={moveAction}
              className="mt-3 flex flex-wrap items-end gap-2"
            >
              <input type="hidden" name="girlId" value={girlId} />
              <div>
                <label
                  htmlFor="targetSquadId"
                  className="sr-only"
                >
                  Target squad
                </label>
                <select
                  id="targetSquadId"
                  name="targetSquadId"
                  defaultValue=""
                  required
                  className="rounded-lg border-2 border-stone-300 px-3 py-2 text-base bg-white focus:border-stone-900 focus:outline-none"
                >
                  <option value="" disabled>
                    Choose a squad…
                  </option>
                  {otherSquads.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={movePending}
                className="inline-flex items-center rounded-full border border-stone-300 bg-white text-sm font-semibold px-4 py-2 hover:bg-stone-50 disabled:opacity-50 transition"
              >
                {movePending ? "Moving..." : "Move"}
              </button>
            </form>
          )}

          {moveState && "error" in moveState && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {moveState.error}
            </p>
          )}
          {moveState && "ok" in moveState && (
            <p
              role="status"
              className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            >
              {moveState.message}
            </p>
          )}
        </div>
      )}

      {confirmingDelete && !editing && (
        <div className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4">
          <p className="text-sm text-red-900 font-semibold">
            Delete {fullName}?
          </p>
          <p className="mt-1 text-sm text-red-800">
            This permanently removes her brand, artifacts, uploaded photos, day
            progress, and every prompt she wrote. Her login ID won&apos;t be
            reused. This can&apos;t be undone.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <form action={deleteGirlAction}>
              <input type="hidden" name="girlId" value={girlId} />
              <button
                type="submit"
                className="inline-flex items-center rounded-full bg-red-700 text-white text-sm font-semibold px-4 py-2 hover:bg-red-800 transition"
              >
                Yes, delete permanently
              </button>
            </form>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="inline-flex items-center rounded-full border border-stone-300 bg-white text-sm font-semibold px-4 py-2 hover:bg-stone-50 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
