import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day6View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import { deriveBrandName, type ColorPalette } from "@/lib/day-2-types";
import {
  hydrateAdIdea,
  hydrateStoryboard,
  seedAdIdea,
  feelingChoices,
  actionForKind,
  ACTION_CHIPS,
  type AdIdea,
} from "@/lib/day-6-types";
import { ARTIFACT_KEYFRAME } from "@/lib/day-7-types";

export const metadata = { title: "Day 6 — The Story · Girls Camp" };
export const dynamic = "force-dynamic";

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asStrings(v: unknown, max: number): string[] {
  return (Array.isArray(v) ? v : [])
    .filter((x): x is string => typeof x === "string")
    .slice(0, max);
}

/** Use her stored idea if she's touched it; otherwise seed from her brand. */
function hasAnyIdeaContent(idea: AdIdea): boolean {
  return Boolean(
    idea.decidedAt ||
      idea.audience.trim() ||
      idea.feeling.trim() ||
      idea.message.trim() ||
      idea.action.trim()
  );
}

export default async function Day6Page() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true, artifacts: true },
  });
  if (!girl) redirect("/login");

  // ── Gates (in order) ──
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");

  // Stage 4 only opens once Stage 3 (Days 3·4·5) is complete.
  const stage4Status = getStageStatus(4, girl.dayProgress);
  if (stage4Status === "locked") redirect("/journey");

  // ── Hydrate the brand she's built (the ad pulls from all of it) ──
  const ctx = buildPromptContext(girl);

  const brandName =
    deriveBrandName({ name: girl.brand?.name, description: girl.brand?.description }) ??
    "your brand";

  const colorsRaw = asObject(girl.brand?.brandColors);
  const colors: ColorPalette = {
    main: typeof colorsRaw?.main === "string" ? colorsRaw.main : "#1a1a1a",
    accent1: typeof colorsRaw?.accent1 === "string" ? colorsRaw.accent1 : "#1a1a1a",
    accent2: typeof colorsRaw?.accent2 === "string" ? colorsRaw.accent2 : "#1a1a1a",
  };
  const tone = asStrings(girl.brand?.tone, 3);
  const feelingWords = asStrings(girl.brand?.feelingWords, 3);

  const logo2D =
    girl.artifacts.find((a) => a.day === 2 && a.type === "logo-2d")?.url ?? null;
  const vibeImage =
    girl.artifacts.find((a) => a.day === 2 && a.type === "vibe-image")?.url ?? null;

  const brandKind = ctx.brand?.siteStructure?.brandKind ?? null;
  const siteUrl = girl.brand?.siteUrl ?? girl.brand?.siteUrlDraft ?? null;

  // ── Ad state ──
  const storedIdea = hydrateAdIdea(girl.brand?.adIdea);
  const initialIdea = hasAnyIdeaContent(storedIdea) ? storedIdea : seedAdIdea(ctx);
  const initialPlan = girl.brand?.adPlan ?? "";
  const initialStoryboard = hydrateStoryboard(girl.brand?.adStoryboard);

  // Frame pictures already uploaded (shared with Day 7 — same ad-keyframe
  // artifacts). Lets the storyboard squares fill in on Day 6.
  const initialThumbs: Record<string, string> = {};
  for (const a of girl.artifacts) {
    if (a.day === 7 && a.type === ARTIFACT_KEYFRAME) {
      const meta = asObject(a.metadata);
      const kfId = typeof meta?.keyframeId === "string" ? meta.keyframeId : null;
      if (kfId) initialThumbs[kfId] = a.url;
    }
  }

  // Choice lists for the idea form.
  const feelingChips = feelingChoices(feelingWords);
  const actionChips = Array.from(
    new Set([actionForKind(brandKind), ...ACTION_CHIPS])
  );

  const day6 = girl.dayProgress.find((p) => p.day === 6);
  const isLocked = day6?.status === "COMPLETED";

  return (
    <div className="relative space-y-5">
      <StickerDeco variant="day" />
      <div className="relative z-10">
        <Link
          href="/journey"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to Journey
        </Link>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--coral-dark)]">
          Stage 4 · Day 6 · The Story
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 6 —{" "}
          <span className="italic text-[var(--coral-dark)]">tell your story</span>
        </h1>
      </div>

      <Day6View
        brandName={brandName}
        description={girl.brand?.description ?? null}
        targetAudience={girl.brand?.targetAudience ?? null}
        tagline={girl.brand?.tagline ?? null}
        tone={tone}
        feelingWords={feelingWords}
        colors={colors}
        logo2DUrl={logo2D}
        vibeImageUrl={vibeImage}
        siteUrl={siteUrl}
        feelingChips={feelingChips}
        actionChips={actionChips}
        initialIdea={initialIdea}
        initialPlan={initialPlan}
        initialStoryboard={initialStoryboard}
        initialThumbs={initialThumbs}
        ctx={ctx}
        isLocked={isLocked}
      />
    </div>
  );
}
