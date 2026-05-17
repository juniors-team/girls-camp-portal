"use client";

import { useEffect, useRef, useState } from "react";
import { drawToJpegDataUrl, fileToJpegDataUrl } from "@/lib/photo";

type Phase = "idle" | "starting" | "live" | "preview" | "error";

type Props = {
  /** Called with the JPEG data URL when the user confirms a snap. */
  onCommit: (dataUrl: string) => Promise<void> | void;
  /** Optional: text shown on the primary action when committing. */
  commitLabel?: string;
  /** Whether the parent is busy saving — disables actions + shows pending text. */
  isSaving?: boolean;
};

/**
 * CameraCapture — live webcam capture for the founder photo.
 *
 * Three states the girl sees:
 *   1. "Use camera" / "Or upload a photo" — initial CTAs
 *   2. Live video preview with a Snap button
 *   3. Frozen snapshot preview with Retake / Use this photo
 *
 * If the device has no camera or she denies permission, the file-input
 * fallback still works — she can upload a phone photo via AirDrop or
 * select an existing image.
 */
export function CameraCapture({
  onCommit,
  commitLabel = "Use this photo",
  isSaving = false,
}: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [snap, setSnap] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Callback ref: fires when the <video> mounts/unmounts. Attaches the
  // active stream the moment the element exists, which fixes the
  // race where startCamera() gets the stream before phase=="live"
  // renders the <video>.
  function attachVideo(el: HTMLVideoElement | null) {
    videoRef.current = el;
    if (el && streamRef.current && el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current;
      el.play().catch(() => {
        // Some browsers reject autoplay; user's "Snap" tap retries implicitly.
      });
    }
  }

  // Always stop the camera on unmount so the indicator light goes off.
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  async function startCamera() {
    setError(null);
    setPhase("starting");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera isn't available on this device.");
      setPhase("error");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      // Don't touch videoRef here — the <video> element isn't mounted yet
      // (it only renders in phase "live"). The callback ref attachVideo
      // attaches the stream the instant the element mounts.
      setPhase("live");
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera access was blocked. Allow it in your browser, or upload a photo below."
          : "Couldn't open the camera. Try uploading a photo instead.";
      setError(msg);
      setPhase("error");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function takeSnap() {
    if (!videoRef.current) return;
    try {
      const dataUrl = drawToJpegDataUrl(videoRef.current);
      setSnap(dataUrl);
      stopCamera();
      setPhase("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't capture frame.");
    }
  }

  function retake() {
    setSnap(null);
    startCamera();
  }

  async function commit() {
    if (!snap) return;
    await onCommit(snap);
    // Parent will typically re-render with isSaving; reset locally too
    // for retake-style flows.
    setSnap(null);
    setPhase("idle");
  }

  async function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToJpegDataUrl(file);
      setSnap(dataUrl);
      stopCamera();
      setPhase("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read file.");
    } finally {
      // Reset the input so picking the same file twice still fires.
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-3">
      {phase === "idle" || phase === "error" ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={startCamera}
            disabled={isSaving}
            className="btn-pill primary"
          >
            📷 Use camera
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSaving}
            className="btn-pill"
            style={{ marginLeft: 8 }}
          >
            Or upload a photo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={onFilePicked}
            className="hidden"
            hidden
          />
          {error && (
            <p
              role="alert"
              style={{
                fontFamily: "var(--font-hand)",
                fontSize: 14,
                color: "var(--coral-dark)",
                margin: 0,
              }}
            >
              {error}
            </p>
          )}
        </div>
      ) : null}

      {phase === "starting" && (
        <p
          style={{
            fontFamily: "var(--font-hand)",
            color: "var(--brown)",
            fontSize: 14,
          }}
        >
          Opening camera…
        </p>
      )}

      {phase === "live" && (
        <div className="space-y-2">
          <div
            style={{
              width: "100%",
              maxWidth: 360,
              aspectRatio: "1 / 1",
              borderRadius: 16,
              overflow: "hidden",
              border: "2px solid var(--charcoal)",
              boxShadow: "3px 3px 0 var(--charcoal)",
              background: "var(--charcoal)",
            }}
          >
            <video
              ref={attachVideo}
              autoPlay
              playsInline
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: "scaleX(-1)", // mirror for selfie feel
              }}
            />
          </div>
          <div className="btn-row">
            <button
              type="button"
              onClick={takeSnap}
              className="btn-pill primary"
            >
              📸 Snap
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setPhase("idle");
              }}
              className="btn-pill"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {phase === "preview" && snap && (
        <div className="space-y-2">
          <div
            style={{
              width: "100%",
              maxWidth: 360,
              aspectRatio: "1 / 1",
              borderRadius: 16,
              overflow: "hidden",
              border: "2px solid var(--charcoal)",
              boxShadow: "3px 3px 0 var(--charcoal)",
              background: "var(--cream)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={snap}
              alt="Captured founder photo preview"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <div className="btn-row">
            <button
              type="button"
              onClick={commit}
              disabled={isSaving}
              className="btn-pill primary"
            >
              {isSaving ? "Saving…" : commitLabel + " →"}
            </button>
            <button
              type="button"
              onClick={retake}
              disabled={isSaving}
              className="btn-pill"
            >
              Retake
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
