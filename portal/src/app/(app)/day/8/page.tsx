import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day8View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { deriveBrandName } from "@/lib/day-2-types";
import { ARTIFACT_KEYFRAME } from "@/lib/day-7-types";
import { funLikeCount } from "@/lib/day-8-types";

export const metadata = { title: "Day 8 — Girlstagram · Girls Camp" };
export const dynamic = "force-dynamic";

export default async function Day8Page() {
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
  const day7Done = girl.dayProgress.some(
    (p) => p.day === 7 && p.status === "COMPLETED"
  );
  if (!day7Done) redirect("/day/7");

  // ── Brand context ──
  const brandName =
    deriveBrandName({
      name: girl.brand?.name,
      description: girl.brand?.description,
    }) ?? "your brand";

  const logo2DUrl =
    girl.artifacts.find((a) => a.day === 2 && a.type === "logo-2d")?.url ??
    null;

  // ── Carousel images from keyframe artifacts (sorted by order) ──
  const carouselImages = girl.artifacts
    .filter((a) => a.day === 8 && a.type === ARTIFACT_KEYFRAME)
    .sort((a, b) => {
      const oA =
        typeof (a.metadata as Record<string, unknown>)?.order === "number"
          ? ((a.metadata as Record<string, unknown>).order as number)
          : 99;
      const oB =
        typeof (b.metadata as Record<string, unknown>)?.order === "number"
          ? ((b.metadata as Record<string, unknown>).order as number)
          : 99;
      return oA - oB;
    })
    .map((a) => a.url);

  const likeCount = funLikeCount(girl.id);
  const day8 = girl.dayProgress.find((p) => p.day === 8);
  const isLocked = day8?.status === "COMPLETED";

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
          Stage 4 · Day 8 · Girlstagram
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 8 —{" "}
          <span className="italic text-[var(--coral-dark)]">Girlstagram</span>
        </h1>
      </div>

      <Day8View
        brandName={brandName}
        logo2DUrl={logo2DUrl}
        carouselImages={carouselImages}
        initialUsername={girl.brand?.igUsername ?? null}
        initialCaption={girl.brand?.igCaption ?? null}
        likeCount={likeCount}
        isLocked={isLocked}
      />
    </div>
  );
}
