"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";
import {
  uploadPhotoFromDataUrl,
  pathFromPublicUrl,
  deletePhoto,
} from "@/lib/supabase";
import { isValidPhotoDataUrl } from "@/lib/photo";
import { HEX_RE, type CustomChips } from "@/lib/day-2-types";

type Result = { error: string } | { ok: true };
type UrlResult = { error: string } | { url: string };

const hexSchema = z.string().regex(HEX_RE, "Use a 6-char hex like #FF8494");

const saveBrandIdentitySchema = z.object({
  audienceDetail: z.object({
    ageRange: z.string().trim().min(1).max(60),
    caresAbout: z.string().trim().min(1).max(200),
    spendsTimeAt: z.string().trim().min(1).max(150),
  }),
  tone: z.array(z.string().trim().min(1).max(20)).length(3),
  brandColors: z.object({
    main: hexSchema,
    accent1: hexSchema,
    accent2: hexSchema,
  }),
  feelingWords: z.array(z.string().trim().min(1).max(20)).length(3),
});

/**
 * Save the four input blocks (audience / tone / palette / feeling
 * words) for Day 2. Idempotent — call it any time the girl changes
 * something. Flips DayProgress(day=2) to IN_PROGRESS.
 */
export async function saveBrandIdentityAction(
  payload: unknown
): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = saveBrandIdentitySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error: "Couldn't save — make sure all 4 blocks are filled correctly.",
    };
  }

  await prisma.$transaction(async (tx) => {
    // Upsert: brand row should already exist (seeded), but be defensive
    // in case a girl was admin-added without one.
    await tx.brand.upsert({
      where: { girlId: session.userId },
      update: {
        audienceDetail: parsed.data.audienceDetail as unknown as object,
        tone: parsed.data.tone as unknown as object,
        brandColors: parsed.data.brandColors as unknown as object,
        feelingWords: parsed.data.feelingWords as unknown as object,
      },
      create: {
        girlId: session.userId,
        audienceDetail: parsed.data.audienceDetail as unknown as object,
        tone: parsed.data.tone as unknown as object,
        brandColors: parsed.data.brandColors as unknown as object,
        feelingWords: parsed.data.feelingWords as unknown as object,
      },
    });
    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 2 } },
      update: { status: "IN_PROGRESS" },
      create: {
        girlId: session.userId,
        day: 2,
        status: "IN_PROGRESS",
      },
    });
  });

  return { ok: true };
}

/**
 * Lenient autosave for Day 2's four input blocks. Fires on a debounce
 * while she edits — accepts partial / in-progress values (half-typed
 * hex, only 1 tone chip, etc.) so a refresh restores exactly what she
 * had. saveBrandIdentityAction stays the strict "all 4 valid" gate used
 * by the copy-to-Gemini button.
 */
const looseStr = (max: number) => z.string().max(max).optional();
const autosaveBrandIdentitySchema = z.object({
  audienceDetail: z
    .object({
      ageRange: looseStr(60),
      caresAbout: looseStr(200),
      spendsTimeAt: looseStr(150),
    })
    .partial()
    .optional(),
  tone: z.array(z.string().max(30)).max(3).optional(),
  brandColors: z
    .object({
      main: looseStr(9),
      accent1: looseStr(9),
      accent2: looseStr(9),
    })
    .partial()
    .optional(),
  feelingWords: z.array(z.string().max(30)).max(3).optional(),
});

export async function autosaveBrandIdentityAction(
  payload: unknown
): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = autosaveBrandIdentitySchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't autosave." };
  }
  const { audienceDetail, tone, brandColors, feelingWords } = parsed.data;

  await prisma.$transaction(async (tx) => {
    await tx.brand.upsert({
      where: { girlId: session.userId },
      update: {
        audienceDetail: (audienceDetail ?? {}) as unknown as object,
        tone: (tone ?? []) as unknown as object,
        brandColors: (brandColors ?? {}) as unknown as object,
        feelingWords: (feelingWords ?? []) as unknown as object,
      },
      create: {
        girlId: session.userId,
        audienceDetail: (audienceDetail ?? {}) as unknown as object,
        tone: (tone ?? []) as unknown as object,
        brandColors: (brandColors ?? {}) as unknown as object,
        feelingWords: (feelingWords ?? []) as unknown as object,
      },
    });
    await tx.dayProgress.upsert({
      where: { girlId_day: { girlId: session.userId, day: 2 } },
      update: {},
      create: {
        girlId: session.userId,
        day: 2,
        status: "IN_PROGRESS",
      },
    });
  });

  return { ok: true };
}

/**
 * Add a per-girl custom chip to Brand.customChips so it shows up again
 * on her future renders. Scope: 'tone' | 'feelingWords'.
 */
export async function addCustomChipAction(
  scope: "tone" | "feelingWords",
  chip: string
): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const clean = chip.trim().toLowerCase();
  // Allow letters (any script), numbers, spaces, basic punctuation.
  // Blocks angle-brackets, braces, control chars, emoji.
  if (!clean || clean.length > 30 || /[<>{}/"\\]/.test(clean)) {
    return { error: "Keep it short, skip brackets/slashes/quotes." };
  }

  const brand = await prisma.brand.findUnique({
    where: { girlId: session.userId },
    select: { customChips: true },
  });
  const current = (brand?.customChips ?? null) as
    | Partial<CustomChips>
    | null;
  const tone = Array.isArray(current?.tone) ? [...current.tone] : [];
  const feelingWords = Array.isArray(current?.feelingWords)
    ? [...current.feelingWords]
    : [];
  if (scope === "tone" && !tone.includes(clean)) tone.push(clean);
  if (scope === "feelingWords" && !feelingWords.includes(clean))
    feelingWords.push(clean);

  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { customChips: { tone, feelingWords } as unknown as object },
    create: {
      girlId: session.userId,
      customChips: { tone, feelingWords } as unknown as object,
    },
  });
  return { ok: true };
}

/**
 * Upload the vibe image she generated in Gemini. Saves to the photos
 * bucket and creates / replaces the Artifact(day=2, type='vibe-image').
 */
export async function saveVibeImageAction(
  dataUrl: string
): Promise<UrlResult> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  if (!isValidPhotoDataUrl(dataUrl)) {
    return { error: "Image didn't pass the format/size check." };
  }

  // Stable path so re-uploads overwrite cleanly.
  const path = `artifacts/${session.userId}/day-2/vibe-image.jpg`;
  const upload = await uploadPhotoFromDataUrl(dataUrl, path);
  if ("error" in upload) {
    return { error: `Upload failed: ${upload.error}` };
  }
  const url = `${upload.url}?v=${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    // Replace any existing vibe-image artifact for this girl.
    await tx.artifact.deleteMany({
      where: {
        girlId: session.userId,
        day: 2,
        type: "vibe-image",
      },
    });
    await tx.artifact.create({
      data: {
        girlId: session.userId,
        day: 2,
        type: "vibe-image",
        url,
      },
    });
  });

  return { url };
}

/**
 * Clear the vibe image — used if she wants to start the image flow over.
 */
export async function clearVibeImageAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const artifact = await prisma.artifact.findFirst({
    where: {
      girlId: session.userId,
      day: 2,
      type: "vibe-image",
    },
  });
  if (artifact) {
    const path = pathFromPublicUrl(artifact.url.split("?")[0]);
    if (path) await deletePhoto(path);
    await prisma.artifact.delete({ where: { id: artifact.id } });
  }
  return { ok: true };
}

