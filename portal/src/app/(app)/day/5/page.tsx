import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day4View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import { deriveBrandName, readColorPalette } from "@/lib/day-2-types";

export const metadata = { title: "Day 5 — The Content · Girls Camp" };
export const dynamic = "force-dynamic";

export default async function Day4Page() {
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

  // Day 5 builds directly on Day 4's exported code — gate on it.
  const day3Done = girl.dayProgress.some(
    (p) => p.day === 4 && p.status === "COMPLETED"
  );
  if (!day3Done) redirect("/day/4");

  // ── Recap data from Days 1–3 ──
  const colors = readColorPalette(girl.brand?.brandColors);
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

  const screenshotUrl =
    girl.artifacts.find((a) => a.day === 5 && a.type === "site-screenshot")?.url ??
    null;

  const day4 = girl.dayProgress.find((p) => p.day === 5);
  const isLocked = day4?.status === "COMPLETED";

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
          Stage 3 · Day 5 · The Content
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 5 —{" "}
          <span className="italic text-[var(--pink-cherry)]">
            put it on the internet
          </span>
        </h1>
      </div>

      <Day4View
        brandName={brandName}
        vibeImageUrl={vibeImage}
        logo2DUrl={logo2D}
        colors={colors}
        tone={tone}
        stitchCode={girl.brand?.stitchCode ?? ""}
        initialSiteUrl={girl.brand?.siteUrlDraft ?? ""}
        initialScreenshotUrl={screenshotUrl}
        ctx={ctx}
        isLocked={isLocked}
      />
    </div>
  );
}
