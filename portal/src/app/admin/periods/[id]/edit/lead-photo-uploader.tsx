"use client";

import { useRef, useState, useTransition } from "react";
import { fileToJpegDataUrl } from "@/lib/photo";
import { saveLeadPhotoAction } from "./actions";

type Props = {
  periodSquadId: string;
  squadName: string;
  initialPhotoUrl: string | null;
};

/**
 * Admin file picker for the squad lead's photo. On select:
 *   1. resize to 720px JPEG client-side
 *   2. call saveLeadPhotoAction with the data URL
 *   3. swap the preview to the saved photo on success
 *
 * Replaces an existing photo idempotently. The "Remove" button clears
 * the field on the DB row.
 */
export function LeadPhotoUploader({
  periodSquadId,
  squadName,
  initialPhotoUrl,
}: Props) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    let dataUrl: string;
    try {
      dataUrl = await fileToJpegDataUrl(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read image.");
      return;
    }

    startTransition(async () => {
      const result = await saveLeadPhotoAction(periodSquadId, dataUrl);
      if ("error" in result) {
        setError(result.error);
      } else {
        setPhotoUrl(dataUrl);
      }
    });
  }

  function removePhoto() {
    setError(null);
    startTransition(async () => {
      const result = await saveLeadPhotoAction(periodSquadId, null);
      if ("error" in result) {
        setError(result.error);
      } else {
        setPhotoUrl(null);
      }
    });
  }

  return (
    <div className="flex items-start gap-3">
      <div
        className="size-20 shrink-0 rounded-xl border-2 border-stone-300 bg-stone-100 flex items-center justify-center overflow-hidden"
        aria-label={`${squadName} squad lead photo`}
      >
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={`${squadName} squad lead`}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-xs text-stone-400 italic text-center px-1">
            No photo
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-stone-600 mb-1">
          Squad lead photo
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={onFile}
          className="hidden"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center rounded-full border-2 border-stone-300 bg-white text-xs font-semibold text-stone-700 px-3 py-1.5 hover:bg-stone-50 disabled:opacity-50 transition"
          >
            {pending
              ? "Uploading…"
              : photoUrl
              ? "Replace photo"
              : "Upload photo"}
          </button>
          {photoUrl && (
            <button
              type="button"
              disabled={pending}
              onClick={removePhoto}
              className="inline-flex items-center rounded-full border-2 border-stone-300 bg-white text-xs font-semibold text-red-700 px-3 py-1.5 hover:bg-red-50 disabled:opacity-50 transition"
            >
              Remove
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-stone-500">
          Resized to 720px JPEG on upload. Saves to the period&apos;s squad
          record — shows up on the Day 0 polaroid.
        </p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-red-700">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
