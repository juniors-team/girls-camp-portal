/**
 * Artifact display helpers — turn raw Artifact rows into neatly captioned,
 * media-typed items for the brand-kit gallery.
 *
 * The stored `type` strings are the source of truth (kebab-case, written by
 * each day's actions, e.g. "vibe-image", "ad-keyframe", "ad-video"). URL
 * extensions are an unreliable signal — Supabase Storage URLs often carry no
 * extension or a query string — so we classify primarily BY TYPE, with the
 * URL extension only as a fallback.
 */

export type MediaKind = "image" | "video" | "file";

/** Types we always render as a photo, regardless of URL shape. */
const IMAGE_TYPES = new Set([
  "vibe-image",
  "logo-2d",
  "logo-3d-render",
  "extra-print-3d-render",
  "ad-keyframe",
  "ad-poster",
  "site-screenshot",
]);

/** Types we always render as a video. */
const VIDEO_TYPES = new Set(["ad-video"]);

/** Human captions, by type. Falls back to a Title-Cased version of the type. */
const LABELS: Record<string, string> = {
  "vibe-image": "Your vibe board",
  "logo-2d": "Your logo",
  "logo-3d-render": "Your 3D logo",
  "logo-3d": "Your 3D logo file",
  "extra-print-3d-render": "Your 3D print",
  "extra-print-3d": "Your 3D print file",
  "ad-keyframe": "Ad scene",
  "ad-poster": "Your ad poster",
  "ad-video": "Your ad",
  "site-screenshot": "Your website",
};

const IMG_RE = /\.(png|jpe?g|webp|gif|avif)(\?|#|$)/i;
const VID_RE = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

export function friendlyLabel(type: string): string {
  return (
    LABELS[type] ??
    type.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function classifyKind(type: string, url: string): MediaKind {
  if (VIDEO_TYPES.has(type) || type.includes("video") || VID_RE.test(url)) {
    return "video";
  }
  if (IMAGE_TYPES.has(type) || url.startsWith("data:image") || IMG_RE.test(url)) {
    return "image";
  }
  return "file";
}

export type DisplayArtifact = {
  id: string;
  url: string;
  caption: string;
  day: number;
  type: string;
  kind: MediaKind;
};

type RawArtifact = {
  id: string;
  day: number;
  type: string;
  url: string;
  metadata?: unknown;
};

function metadataCaption(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }
  const md = metadata as Record<string, unknown>;
  for (const key of ["caption", "title", "label", "scene"]) {
    const v = md[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return null;
}

/**
 * Build the gallery groups. Captions prefer any caption/title carried in the
 * artifact metadata (so an ad scene shows its real scene line); otherwise the
 * friendly label, numbered when the same label repeats ("Ad scene 1", "2"…).
 */
export function buildDisplayGroups(artifacts: RawArtifact[]): {
  images: DisplayArtifact[];
  videos: DisplayArtifact[];
  files: DisplayArtifact[];
} {
  const labelTotals = new Map<string, number>();
  for (const a of artifacts) {
    const l = friendlyLabel(a.type);
    labelTotals.set(l, (labelTotals.get(l) ?? 0) + 1);
  }

  const labelSeen = new Map<string, number>();
  const items: DisplayArtifact[] = artifacts.map((a) => {
    const kind = classifyKind(a.type, a.url);
    const base = friendlyLabel(a.type);
    let caption = metadataCaption(a.metadata);
    if (!caption) {
      if ((labelTotals.get(base) ?? 0) > 1) {
        const n = (labelSeen.get(base) ?? 0) + 1;
        labelSeen.set(base, n);
        caption = `${base} ${n}`;
      } else {
        caption = base;
      }
    }
    return { id: a.id, url: a.url, caption, day: a.day, type: a.type, kind };
  });

  return {
    images: items.filter((i) => i.kind === "image"),
    videos: items.filter((i) => i.kind === "video"),
    files: items.filter((i) => i.kind === "file"),
  };
}
