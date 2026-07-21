"use client";

/**
 * AdVideoUploader — Day 7 Step 4. The finish line. She uploads her final
 * 15-second video. The browser PUTs the file straight to Supabase via a
 * signed upload URL (same path Day 2 uses for 3D models) — this skips
 * Vercel's ~4.5MB server-action body cap that used to reject real clips.
 * A lower-emphasis poster fallback lets a girl who couldn't finish the
 * video still leave with an ad.
 */

import { useRef, useState, useTransition } from "react";
import { fileToJpegDataUrl } from "@/lib/photo";
import { ALLOWED_VIDEO_EXT, MAX_VIDEO_BYTES } from "@/lib/day-7-types";
import "./ad-video-uploader.css";

type UploadResult = { url: string } | { error: string };
type SignedResult =
  | { uploadUrl: string; path: string; ext: string }
  | { error: string };

type Props = {
  videoUrl: string | null;
  posterUrl: string | null;
  disabled?: boolean;
  onCreateVideoUploadUrl: (fileName: string, fileSize: number) => Promise<SignedResult>;
  onRecordVideo: (path: string, ext: string) => Promise<UploadResult>;
  onUploadPoster: (dataUrl: string) => Promise<UploadResult>;
};

/**
 * PUT a file straight to Supabase via a signed upload URL. Bypasses the
 * Vercel server-action request-body cap (~4.5MB) that blocked large videos.
 */
async function putToSignedUrl(uploadUrl: string, file: File): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "content-type": file.type || "video/mp4",
      "x-upsert": "true",
    },
    body: file,
  });
  if (!res.ok) {
    throw new Error(`Upload failed (${res.status}). Try again.`);
  }
}

export function AdVideoUploader({
  videoUrl,
  posterUrl,
  disabled,
  onCreateVideoUploadUrl,
  onRecordVideo,
  onUploadPoster,
}: Props) {
  const videoRef = useRef<HTMLInputElement | null>(null);
  const posterRef = useRef<HTMLInputElement | null>(null);
  const [pendingVideo, startVideo] = useTransition();
  const [pendingPoster, startPoster] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onVideoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    if (!ALLOWED_VIDEO_EXT.has(ext)) {
      setError("Use an .mp4, .mov, .webm, or .m4v file.");
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError("That video's too big. Keep it under 50MB (15 seconds is plenty).");
      return;
    }
    startVideo(async () => {
      const signed = await onCreateVideoUploadUrl(file.name, file.size);
      if ("error" in signed) {
        setError(signed.error);
        return;
      }
      try {
        await putToSignedUrl(signed.uploadUrl, file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
        return;
      }
      const r = await onRecordVideo(signed.path, signed.ext);
      if ("error" in r) setError(r.error);
    });
  }

  function onPosterFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    startPoster(async () => {
      try {
        const dataUrl = await fileToJpegDataUrl(file);
        const r = await onUploadPoster(dataUrl);
        if ("error" in r) setError(r.error);
      } catch {
        setError("Couldn't read that image. Try another.");
      }
    });
  }

  return (
    <div className="avu">
      {/* Primary — the video */}
      <div className="avu-main">
        {videoUrl ? (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video className="avu-video" src={videoUrl} controls playsInline />
        ) : (
          <div className="avu-drop" aria-hidden>
            <span>🎬</span>
            <p>Your 15-second ad goes here</p>
          </div>
        )}
        {!disabled && (
          <button
            type="button"
            className="v3-glossy"
            onClick={() => videoRef.current?.click()}
            disabled={pendingVideo}
          >
            {pendingVideo ? "Uploading…" : videoUrl ? "Replace video" : "Upload your ad video"}
          </button>
        )}
        <input
          ref={videoRef}
          type="file"
          accept="video/*"
          className="avu-input"
          onChange={onVideoFile}
          disabled={disabled}
        />
      </div>

      {/* Fallback — a poster */}
      <div className="avu-fallback">
        <p className="avu-fallback-help">
          Couldn&apos;t finish the video? Upload your favorite picture as your
          ad poster — that still counts.
        </p>
        <div className="avu-fallback-row">
          {posterUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={posterUrl} alt="Your ad poster" className="avu-poster" />
          )}
          {!disabled && (
            <button
              type="button"
              className="v3-soft-btn"
              onClick={() => posterRef.current?.click()}
              disabled={pendingPoster}
            >
              {pendingPoster ? "Uploading…" : posterUrl ? "Change poster" : "Upload a poster instead"}
            </button>
          )}
        </div>
        <input
          ref={posterRef}
          type="file"
          accept="image/*"
          className="avu-input"
          onChange={onPosterFile}
          disabled={disabled}
        />
      </div>

      {error && <p className="avu-error" role="alert">{error}</p>}
    </div>
  );
}
