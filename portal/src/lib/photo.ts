/**
 * Data URL helpers for founder + squad-lead photos.
 *
 * Photos travel as base64 `data:image/...;base64,...` strings — no
 * filesystem writes (works on Vercel), no separate storage provider for
 * v1. We cap size by resizing to 720px max on the longest edge before
 * encoding, which keeps a JPEG quality 0.85 photo at ~80–300KB.
 */

const ACCEPTED_MIME = /^data:image\/(jpeg|png|webp);base64,/;

/** Max raw character length of a data URL after resize. 2MB is generous. */
export const MAX_DATA_URL_BYTES = 2_000_000;

export function isValidPhotoDataUrl(s: unknown): s is string {
  return (
    typeof s === "string" &&
    ACCEPTED_MIME.test(s) &&
    s.length <= MAX_DATA_URL_BYTES
  );
}

export const MAX_PHOTO_EDGE = 720;

/**
 * Browser-side: take a `<video>` or `<img>` source, draw it onto an
 * offscreen canvas resized to MAX_PHOTO_EDGE on its longest edge, and
 * return a JPEG data URL. Quality defaults to 0.85.
 *
 * Only callable from a "use client" component — uses DOM APIs.
 */
export function drawToJpegDataUrl(
  source: HTMLVideoElement | HTMLImageElement,
  quality: number = 0.85
): string {
  const isVideo = source instanceof HTMLVideoElement;
  const srcW = isVideo
    ? (source as HTMLVideoElement).videoWidth
    : (source as HTMLImageElement).naturalWidth;
  const srcH = isVideo
    ? (source as HTMLVideoElement).videoHeight
    : (source as HTMLImageElement).naturalHeight;

  if (!srcW || !srcH) {
    throw new Error("Source has no intrinsic size yet — wait for it to load.");
  }

  const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(srcW, srcH));
  const dstW = Math.round(srcW * scale);
  const dstH = Math.round(srcH * scale);

  const canvas = document.createElement("canvas");
  canvas.width = dstW;
  canvas.height = dstH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  ctx.drawImage(source, 0, 0, dstW, dstH);
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Browser-side: read a File (from `<input type="file">`) and return a
 * JPEG data URL resized to MAX_PHOTO_EDGE. Used by the admin lead-photo
 * uploader.
 */
export async function fileToJpegDataUrl(
  file: File,
  quality: number = 0.85
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File must be an image.");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not load image."));
    });
    return drawToJpegDataUrl(img, quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
