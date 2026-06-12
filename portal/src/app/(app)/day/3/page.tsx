import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day3View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import { deriveBrandName, type ColorPalette } from "@/lib/day-2-types";
import {
  EMPTY_SITE_STRUCTURE,
  normalizeBrandKind,
  type SiteStructure,
  type BrandKind,
  type WireframeBlock,
  type WireframeBlockType,
} from "@/lib/day-3-types";

export const metadata = { title: "Day 3 — Build the Foundation · Girls Camp" };
export const dynamic = "force-dynamic";

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function hydrateStructure(raw: unknown): SiteStructure {
  const o = asObject(raw);
  if (!o) return EMPTY_SITE_STRUCTURE;
  const brandKind = normalizeBrandKind(
    typeof o.brandKind === "string" ? o.brandKind : null
  );
  const blocksRaw = Array.isArray(o.blocks) ? o.blocks : [];
  const blocks: WireframeBlock[] = blocksRaw.flatMap((b) => {
    const bo = asObject(b);
    if (!bo) return [];
    const id = typeof bo.id === "string" ? bo.id : null;
    const type = typeof bo.type === "string" ? bo.type : null;
    if (!id || !type) return [];
    const propsRaw = asObject(bo.props);
    const title =
      propsRaw && typeof propsRaw.title === "string" ? propsRaw.title : "";
    const align =
      bo.align === "left" || bo.align === "center" || bo.align === "right"
        ? bo.align
        : undefined;
    return [{ id, type: type as WireframeBlockType, props: { title }, ...(align ? { align } : {}) }];
  });
  return { brandKind, blocks };
}

export default async function Day3Page() {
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
  const stage3Status = getStageStatus(3, girl.dayProgress);
  if (stage3Status === "locked") redirect("/journey");

  const day2Done = girl.dayProgress.some(
    (p) => p.day === 2 && p.status === "COMPLETED"
  );
  if (!day2Done) redirect("/day/2");

  // ── Recap data from Days 1+2 ──
  const colorsRaw = asObject(girl.brand?.brandColors);
  const colors: ColorPalette = {
    main: typeof colorsRaw?.main === "string" ? colorsRaw.main : "#000000",
    accent1: typeof colorsRaw?.accent1 === "string" ? colorsRaw.accent1 : "#000000",
    accent2: typeof colorsRaw?.accent2 === "string" ? colorsRaw.accent2 : "#000000",
  };
  const tone = (Array.isArray(girl.brand?.tone) ? (girl.brand.tone as unknown[]) : [])
    .filter((x): x is string => typeof x === "string")
    .slice(0, 3);

  const vibeImage =
    girl.artifacts.find((a) => a.day === 2 && a.type === "vibe-image")?.url ?? null;
  const logo2D =
    girl.artifacts.find((a) => a.day === 2 && a.type === "logo-2d")?.url ?? null;

  const brandName =
    deriveBrandName({ name: girl.brand?.name, description: girl.brand?.description }) ??
    "your brand";

  // ── Brand kind from Day 1 worldDump (the source of truth) ──
  const worldDump = asObject(girl.brand?.worldDump);
  const brandKindFromDay1: BrandKind | null = normalizeBrandKind(
    typeof worldDump?.brandKind === "string" ? worldDump.brandKind : null
  );

  // ── Day 3 hydration ──
  const siteStructure = hydrateStructure(girl.brand?.siteStructure);

  // If Day 3 already has a brandKind saved, use it. Otherwise fall back to Day 1.
  const resolvedBrandKind: BrandKind | null =
    siteStructure.brandKind ?? brandKindFromDay1;

  // Merge resolved brandKind into the structure so the view has a single source
  const initialSiteStructure: SiteStructure = {
    brandKind: resolvedBrandKind,
    blocks: siteStructure.blocks,
  };

  const day3 = girl.dayProgress.find((p) => p.day === 3);
  const isLocked = day3?.status === "COMPLETED";

  const ctx = buildPromptContext(girl);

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
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--pink-berry)]">
          Stage 3 · Day 3 · Foundation
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 3 —{" "}
          <span className="italic text-[var(--pink-cherry)]">
            build the foundation
          </span>
        </h1>
      </div>

      <Day3View
        brandName={brandName}
        vibeImageUrl={vibeImage}
        logo2DUrl={logo2D}
        colors={colors}
        tone={tone}
        initialSiteStructure={initialSiteStructure}
        initialStitchCode={girl.brand?.stitchCode ?? ""}
        brandKindFromDay1={brandKindFromDay1}
        ctx={ctx}
        isLocked={isLocked}
      />
    </div>
  );
}
