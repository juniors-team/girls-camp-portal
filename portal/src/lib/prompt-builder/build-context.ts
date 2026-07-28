/**
 * buildPromptContext — turns a fully-loaded Girl (with brand + artifacts)
 * into a PromptContext that any day's template can read from.
 *
 * Centralizes the "what should a Day N prompt know about earlier days?"
 * decision so individual day pages don't drift in what they expose.
 */

import type { Girl, Brand, Artifact } from "@prisma/client";
import type { PromptContext } from "./types";
import { normalizeHex } from "@/lib/day-2-types";

type GirlWithBrandAndArtifacts = Girl & {
  brand: Brand | null;
  artifacts: Artifact[];
};

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function pickStr(o: Record<string, unknown> | null, k: string): string | undefined {
  const v = o?.[k];
  return typeof v === "string" ? v : undefined;
}

function pickBool(o: Record<string, unknown> | null, k: string): boolean | undefined {
  const v = o?.[k];
  return typeof v === "boolean" ? v : undefined;
}

export function buildPromptContext(
  girl: GirlWithBrandAndArtifacts
): PromptContext {
  const brand = girl.brand;
  const audienceRaw = asObject(brand?.audienceDetail);
  const colorsRaw = asObject(brand?.brandColors);
  const logoRaw = asObject(brand?.logoConfig);
  const structureRaw = asObject(brand?.siteStructure);
  const observationsRaw = asObject(brand?.siteObservations);

  const artifactsByType: Record<string, string | undefined> = {};
  for (const a of girl.artifacts) {
    artifactsByType[`${a.day}-${a.type}`] = a.url;
  }
  // Day 2 artifacts — surface by short keys so templates don't deal in numbers
  const vibeImage =
    girl.artifacts.find((a) => a.day === 2 && a.type === "vibe-image")?.url ??
    null;
  const logo2D =
    girl.artifacts.find((a) => a.day === 2 && a.type === "logo-2d")?.url ?? null;
  // 3D artifacts moved to Day 3 (Brand Story part 2 — "Make It 3D").
  const logo3DRender =
    girl.artifacts.find((a) => a.day === 3 && a.type === "logo-3d-render")?.url ??
    null;
  const logo3D =
    girl.artifacts.find((a) => a.day === 3 && a.type === "logo-3d")?.url ?? null;
  const extraPrint3DRender =
    girl.artifacts.find(
      (a) => a.day === 3 && a.type === "extra-print-3d-render"
    )?.url ?? null;
  const extraPrint3D =
    girl.artifacts.find((a) => a.day === 3 && a.type === "extra-print-3d")?.url ??
    null;

  return {
    girl: {
      firstName: girl.firstName,
      age: girl.age,
    },
    brand: {
      name: brand?.name ?? null,
      description: brand?.description ?? null,
      targetAudience: brand?.targetAudience ?? null,
      brandStory: brand?.brandStory ?? null,
      tone: asStringArray(brand?.tone),
      feelingWords: asStringArray(brand?.feelingWords),
      audienceDetail: audienceRaw
        ? {
            ageRange: pickStr(audienceRaw, "ageRange"),
            caresAbout: pickStr(audienceRaw, "caresAbout"),
            spendsTimeAt: pickStr(audienceRaw, "spendsTimeAt"),
          }
        : null,
      brandColors: colorsRaw
        ? {
            main: normalizeHex(pickStr(colorsRaw, "main")),
            accent1: normalizeHex(pickStr(colorsRaw, "accent1")),
            accent2: normalizeHex(pickStr(colorsRaw, "accent2")),
          }
        : null,
      logoConfig: logoRaw
        ? {
            shape: pickStr(logoRaw, "shape"),
            includesImage: pickBool(logoRaw, "includesImage"),
            imageDescription: pickStr(logoRaw, "imageDescription"),
            fontStyle: pickStr(logoRaw, "fontStyle"),
            contentType: pickStr(logoRaw, "contentType"),
            logoText: pickStr(logoRaw, "logoText"),
          }
        : null,
      extraPrintChoice: brand?.extraPrintChoice ?? null,
      siteFormat: brand?.siteFormat ?? null,
      siteStructure: structureRaw
        ? {
            brandKind: (() => {
              const k = pickStr(structureRaw, "brandKind");
              if (
                k === "product" ||
                k === "community" ||
                k === "service" ||
                k === "event" ||
                k === "creator"
              ) {
                return k;
              }
              return null;
            })(),
            blocks: Array.isArray(structureRaw.blocks)
              ? (structureRaw.blocks as Array<Record<string, unknown>>).flatMap(
                  (b) => {
                    const id = pickStr(b, "id");
                    const type = pickStr(b, "type");
                    if (!id || !type) return [];
                    const propsRaw = asObject(b.props);
                    return [
                      {
                        id,
                        type,
                        props: { title: pickStr(propsRaw, "title") },
                      },
                    ];
                  }
                )
              : [],
          }
        : null,
      siteUrlDraft: brand?.siteUrlDraft ?? null,
      siteObservations: observationsRaw
        ? {
            tappedFirst: pickStr(observationsRaw, "tappedFirst"),
            gotStuck: pickStr(observationsRaw, "gotStuck"),
            surprise: pickStr(observationsRaw, "surprise"),
            observedAt: pickStr(observationsRaw, "observedAt"),
          }
        : null,
      oneFix: brand?.oneFix ?? null,
      brandVoiceUses: asStringArray(brand?.brandVoiceUses),
      brandVoiceNever: asStringArray(brand?.brandVoiceNever),
      siteUrl: brand?.siteUrl ?? null,
      tagline: brand?.tagline ?? null,
      pitchBullets: asStringArray(brand?.pitchBullets),
    },
    artifacts: {
      vibeImage,
      logo2D,
      logo3DRender,
      logo3D,
      extraPrint3DRender,
      extraPrint3D,
    },
  };
}
