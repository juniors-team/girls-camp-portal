import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day2BrandIdentityView } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import type {
  AudienceDetail,
  ColorPalette,
  CustomChips,
} from "@/lib/day-2-types";

export const metadata = { title: "Day 2 — Brand Identity · Girls Camp" };
export const dynamic = "force-dynamic";

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}
function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

export default async function Day2Page() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true, artifacts: true },
  });
  if (!girl) redirect("/login");

  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");
  const stage2Status = getStageStatus(2, girl.dayProgress);
  if (stage2Status === "locked") redirect("/journey");

  // Build the unified prompt context (covers all past days + artifacts)
  // and pull Day 1 brand off it for the recap card.
  const ctx = buildPromptContext(girl);
  const day1 = {
    name: ctx.brand?.name ?? null,
    description: ctx.brand?.description ?? null,
    targetAudience: ctx.brand?.targetAudience ?? null,
    brandStory: ctx.brand?.brandStory ?? null,
  };

  // Hydrate Day 2 inputs from Brand JSON columns.
  const audienceRaw = asObject(girl.brand?.audienceDetail);
  const initialAudience: AudienceDetail = {
    ageRange:
      typeof audienceRaw?.ageRange === "string" ? audienceRaw.ageRange : "",
    caresAbout:
      typeof audienceRaw?.caresAbout === "string"
        ? audienceRaw.caresAbout
        : "",
    spendsTimeAt:
      typeof audienceRaw?.spendsTimeAt === "string"
        ? audienceRaw.spendsTimeAt
        : "",
  };

  const initialTone = asStringArray(girl.brand?.tone).slice(0, 3);
  const initialFeelings = asStringArray(girl.brand?.feelingWords).slice(0, 3);

  const colorsRaw = asObject(girl.brand?.brandColors);
  const initialColors: ColorPalette = {
    main: typeof colorsRaw?.main === "string" ? colorsRaw.main : "",
    accent1:
      typeof colorsRaw?.accent1 === "string" ? colorsRaw.accent1 : "",
    accent2:
      typeof colorsRaw?.accent2 === "string" ? colorsRaw.accent2 : "",
  };

  const customRaw = asObject(girl.brand?.customChips) as
    | Partial<CustomChips>
    | null;
  const customChipsTone = Array.isArray(customRaw?.tone)
    ? customRaw.tone.filter((x): x is string => typeof x === "string")
    : [];
  const customChipsFeeling = Array.isArray(customRaw?.feelingWords)
    ? customRaw.feelingWords.filter((x): x is string => typeof x === "string")
    : [];

  const vibeArtifact = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "vibe-image"
  );

  return (
    <div className="relative space-y-5">
      <StickerDeco variant="day" />
      <div className="relative z-10">
        <Link
          href="/journey"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to journey
        </Link>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--pink-berry)]">
          Stage 2 · Brand Story
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 2 —{" "}
          <span className="italic text-[var(--pink-cherry)]">
            give it a face
          </span>
        </h1>
      </div>

      <Day2BrandIdentityView
        day1={day1}
        initialAudience={initialAudience}
        initialTone={initialTone}
        initialColors={initialColors}
        initialFeelings={initialFeelings}
        customChipsTone={customChipsTone}
        customChipsFeeling={customChipsFeeling}
        vibeImageUrl={vibeArtifact?.url ?? null}
      />
    </div>
  );
}
