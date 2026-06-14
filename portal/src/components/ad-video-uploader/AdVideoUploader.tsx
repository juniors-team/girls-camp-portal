"use client";

/**
 * AdVideoUploader — Day 7 Step 4. The finish line. She uploads her final
 * 15-second video (raw binary via FormData → uploadBinary, same path Day 2
 * uses for 3D models). A lower-emphasis poster fallback lets a girl who
 * couldn't finish the video still leave with an ad.
 */

import { useRef, useState, useTransition } from "react";
import { fileToJpegDataUrl } from "@/lib/photo";
import { ALLOWED_VIDEO_EXT, MAX_VIDEO_BYTES } from "@/lib/day-7-types";
import "./ad-video-uploader.css";

type UploadResult = { url: string } | { error: string };

type Props = {
  videoUrl: string | null;
  posterUrl: string | null;
  disabled?: boolean;
  onUploadVideo: (formData: FormData) => Promise<UploadResult>;
  onUploadPoster: (dataUrl: string) => Promise<UploadResult>;
};

export function AdVideoUploader({
  videoUrl,
  posterUrl,
  disabled,
  onUploadVideo,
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
      setError("That video's too big. Keep it under ~120MB (15 seconds is plenty).");
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    startVideo(async () => {
      const r = await onUploadVideo(fd);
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
