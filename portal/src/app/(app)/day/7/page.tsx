import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day7View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import { deriveBrandName, type ColorPalette } from "@/lib/day-2-types";
import { hydrateAdIdea, hydrateStoryboard } from "@/lib/day-6-types";
import { ARTIFACT_KEYFRAME, ARTIFACT_VIDEO, ARTIFACT_POSTER } from "@/lib/day-7-types";

export const metadata = { title: "Day 7 — The Ad · Girls Camp" };
export const dynamic = "force-dynamic";

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

export default async function Day7Page() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true, artifacts: true },
  });
  if (!girl) redirect("/login");

  // ── Gates ──
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");
  if (getStageStatus(4, girl.dayProgress) === "locked") redirect("/journey");
  const day6Done = girl.dayProgress.some(
    (p) => p.day === 6 && p.status === "COMPLETED"
  );
  if (!day6Done) redirect("/day/6");

  // ── The ad she planned on Day 6 ──
  const storyboard = hydrateStoryboard(girl.brand?.adStoryboard);
  if (!storyboard) redirect("/day/6"); // no plan → nothing to film
  const idea = hydrateAdIdea(girl.brand?.adIdea);
  const ctx = buildPromptContext(girl);

  // ── Recap fields ──
  const brandName =
    deriveBrandName({ name: girl.brand?.name, description: girl.brand?.description }) ??
    "your brand";
  const colorsRaw = asObject(girl.brand?.brandColors);
  const colors: ColorPalette = {
    main: typeof colorsRaw?.main === "string" ? colorsRaw.main : "#1a1a1a",
    accent1: typeof colorsRaw?.accent1 === "string" ? colorsRaw.accent1 : "#1a1a1a",
    accent2: typeof colorsRaw?.accent2 === "string" ? colorsRaw.accent2 : "#1a1a1a",
  };
  const logo2D =
    girl.artifacts.find((a) => a.day === 2 && a.type === "logo-2d")?.url ?? null;

  // ── Day 7 uploads ──
  const keyframeThumbs: Record<string, string> = {};
  for (const a of girl.artifacts) {
    if (a.day === 7 && a.type === ARTIFACT_KEYFRAME) {
      const meta = asObject(a.metadata);
      const kfId = typeof meta?.keyframeId === "string" ? meta.keyframeId : null;
      if (kfId) keyframeThumbs[kfId] = a.url;
    }
  }
  const videoUrl =
    girl.artifacts.find((a) => a.day === 7 && a.type === ARTIFACT_VIDEO)?.url ?? null;
  const posterUrl =
    girl.artifacts.find((a) => a.day === 7 && a.type === ARTIFACT_POSTER)?.url ?? null;

  const day7 = girl.dayProgress.find((p) => p.day === 7);
  const isLocked = day7?.status === "COMPLETED";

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
          Stage 4 · Day 7 · The Ad
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 7 —{" "}
          <span className="italic text-[var(--coral-dark)]">make it move</span>
        </h1>
      </div>

      <Day7View
        brandName={brandName}
        colors={colors}
        logo2DUrl={logo2D}
        storyboard={storyboard}
        idea={idea}
        keyframeThumbs={keyframeThumbs}
        videoUrl={videoUrl}
        posterUrl={posterUrl}
        ctx={ctx}
        isLocked={isLocked}
      />
    </div>
  );
}
