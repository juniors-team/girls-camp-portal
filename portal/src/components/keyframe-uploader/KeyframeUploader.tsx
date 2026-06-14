"use client";

/**
 * KeyframeUploader — Day 7 Step 1. One per storyboard picture. The girl
 * generates the image in Gemini, then uploads it here. Resizes client-side
 * to a JPEG data URL (same as the Day 4 screenshot path) and hands it to the
 * parent's server action.
 */

import { useRef, useState, useTransition } from "react";
import { fileToJpegDataUrl } from "@/lib/photo";
import "./keyframe-uploader.css";

type Props = {
  label: string;
  current: string | null;
  disabled?: boolean;
  onUpload: (dataUrl: string) => Promise<{ url: string } | { error: string }>;
};

export function KeyframeUploader({ label, current, disabled, onUpload }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function pick() {
    if (disabled || pending) return;
    inputRef.current?.click();
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-pick of the same file
    if (!file) return;
    setError(null);
    start(async () => {
      try {
        const dataUrl = await fileToJpegDataUrl(file);
        const result = await onUpload(dataUrl);
        if ("error" in result) setError(result.error);
      } catch {
        setError("Couldn't read that image. Try another.");
      }
    });
  }

  return (
    <div className="kfu">
      {current ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={current} alt={label} className="kfu-thumb" />
      ) : (
        <div className="kfu-empty" aria-hidden>
          <span>🖼️</span>
        </div>
      )}
      <div className="kfu-body">
        <p className="kfu-label">{label}</p>
        {!disabled && (
          <button type="button" className="kfu-btn" onClick={pick} disabled={pending}>
            {pending ? "Uploading…" : current ? "Change picture" : "Upload picture"}
          </button>
        )}
        {error && <p className="kfu-error">{error}</p>}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="kfu-input"
        onChange={onFile}
        disabled={disabled}
      />
    </div>
  );
}
