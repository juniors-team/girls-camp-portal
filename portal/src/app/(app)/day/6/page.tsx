import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day5View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import { deriveBrandName, readColorPalette } from "@/lib/day-2-types";
import { hydratePitchBullets } from "@/lib/day-5-types";

export const metadata = { title: "Day 6 — The Pitch · Girls Camp" };
export const dynamic = "force-dynamic";

function asStrings(v: unknown, max: number): string[] {
  return (Array.isArray(v) ? v : [])
    .filter((x): x is string => typeof x === "string")
    .slice(0, max);
}

export default async function Day5Page() {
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

  // Day 4 is the hard gate (the foundation the brand is built on, and the
  // last Stage-3 day guaranteed present). Day 5 (the live deploy) is a SOFT
  // dependency — if it isn't done, she can still draft her pitch; the live
  // site preview just shows a placeholder until Day 5 is finished.
  const day3Done = girl.dayProgress.some(
    (p) => p.day === 4 && p.status === "COMPLETED"
  );
  if (!day3Done) redirect("/day/4");
  const day4Done = girl.dayProgress.some(
    (p) => p.day === 5 && p.status === "COMPLETED"
  );

  // ── Highlight-reel data: the whole brand on one card ──
  const colors = readColorPalette(girl.brand?.brandColors);
  const tone = asStrings(girl.brand?.tone, 3);
  const feelingWords = asStrings(girl.brand?.feelingWords, 3);

  const vibeImage =
    girl.artifacts.find((a) => a.day === 2 && a.type === "vibe-image")?.url ?? null;
  const logo2D =
    girl.artifacts.find((a) => a.day === 2 && a.type === "logo-2d")?.url ?? null;
  // Day 5 deliverable — read-only here. Null until Day 5 is merged + done.
  const siteScreenshot =
    girl.artifacts.find((a) => a.day === 5 && a.type === "site-screenshot")?.url ??
    null;

  const brandName =
    deriveBrandName({ name: girl.brand?.name, description: girl.brand?.description }) ??
    "your brand";

  // Prefer the locked final URL; fall back to the Day 5 draft.
  const siteUrl = girl.brand?.siteUrl ?? null;
  const siteUrlDraft = girl.brand?.siteUrlDraft ?? null;

  const day5 = girl.dayProgress.find((p) => p.day === 6);
  const isLocked = day5?.status === "COMPLETED";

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
          Stage 3 · Day 6 · The Pitch
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 6 —{" "}
          <span className="italic text-[var(--pink-cherry)]">
            say it out loud
          </span>
        </h1>
      </div>

      <Day5View
        brandName={brandName}
        description={girl.brand?.description ?? null}
        targetAudience={girl.brand?.targetAudience ?? null}
        brandStory={girl.brand?.brandStory ?? null}
        tone={tone}
        feelingWords={feelingWords}
        colors={colors}
        vibeImageUrl={vibeImage}
        logo2DUrl={logo2D}
        siteScreenshotUrl={siteScreenshot}
        siteUrl={siteUrl}
        siteUrlDraft={siteUrlDraft}
        day4Done={day4Done}
        initialBullets={hydratePitchBullets(girl.brand?.pitchBullets)}
        initialTagline={girl.brand?.tagline ?? ""}
        ctx={ctx}
        isLocked={isLocked}
      />
    </div>
  );
}
