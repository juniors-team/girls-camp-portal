"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CameraCapture } from "@/components/camera-capture";
import { saveGirlPhotoAction } from "@/app/drop/actions";
// CameraCapture uses the .btn-pill / .btn-row classes defined in Day 0's
// stylesheet. Pull them in so the capture UI looks identical here. All of
// day0.css is class-scoped (no bare element selectors), so importing it on
// the dashboard can't restyle the hero.
import "@/app/drop/day0.css";

/**
 * FounderPhotoEditor — the circular founder-photo tile on the dashboard hero,
 * plus a "Change photo" affordance so a girl can retake/replace her photo any
 * day if she doesn't like it. Reuses the Day 0 capture flow + saveGirlPhotoAction.
 */
export function FounderPhotoEditor({
  founderName,
  initialPhotoUrl,
}: {
  founderName: string;
  initialPhotoUrl: string | null;
}) {
  const router = useRouter();
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCommit(dataUrl: string) {
    setSaving(true);
    setError(null);
    try {
      const result = await saveGirlPhotoAction(dataUrl);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      // Show the new photo immediately from the captured data URL; refresh
      // so the server-rendered URL syncs on the next navigation.
      setPhotoUrl(dataUrl);
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="relative size-[228px] sm:size-[260px] rounded-full bg-[var(--cream)] border border-[rgba(229,74,98,0.18)] overflow-hidden flex items-center justify-center">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={`${founderName} — founder photo`}
            className="w-full h-full object-cover"
          />
        ) : (
          <span
            className="text-[var(--brown)] text-base px-4 text-center"
            style={{ fontFamily: "var(--font-hand)" }}
          >
            Your founder photo
          </span>
        )}

        {/* Change-photo button — bottom of the tile, above the ring stack */}
        <button
          type="button"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 bg-white/95 backdrop-blur border border-[rgba(229,74,98,0.18)] rounded-[100px] px-3 py-1.5 text-xs font-bold text-[var(--charcoal)] shadow-[0_6px_16px_-4px_rgba(229,74,98,0.28)] hover:-translate-y-[1px] hover:-translate-x-1/2 transition"
        >
          {photoUrl ? "📷 Change photo" : "📷 Add photo"}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(46,32,28,0.55)] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Change your founder photo"
        >
          <div className="w-full max-w-md rounded-[22px] bg-[var(--cream)] border border-[rgba(229,74,98,0.18)] shadow-[0_20px_60px_-10px_rgba(46,32,28,0.45)] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  className="text-xl text-[var(--charcoal)]"
                  style={{ fontFamily: "var(--font-display)", fontStyle: "italic" }}
                >
                  New founder photo
                </h2>
                <p
                  className="mt-1 text-sm text-[var(--brown)]"
                  style={{ fontFamily: "var(--font-hand)" }}
                >
                  Snap a new one or upload — this replaces your old photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={saving}
                aria-label="Close"
                className="shrink-0 rounded-full border border-[rgba(229,74,98,0.18)] bg-white size-8 flex items-center justify-center text-[var(--charcoal)] hover:bg-[var(--cream)] disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            <div className="mt-4">
              <CameraCapture
                onCommit={handleCommit}
                commitLabel="Use this photo"
                isSaving={saving}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="mt-3 text-sm"
                style={{ fontFamily: "var(--font-hand)", color: "var(--coral-dark)" }}
              >
                {error}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
