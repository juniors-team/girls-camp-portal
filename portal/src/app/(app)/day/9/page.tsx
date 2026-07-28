import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day9View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { deriveBrandName } from "@/lib/day-2-types";
import { hydratePitchBullets } from "@/lib/day-5-types";
import { hydrateChecklist } from "@/lib/day-8-types";
import { pickQuote } from "@/lib/day-9-types";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";

export const metadata = { title: "Day 9 — Launch Day · Girls Camp" };
export const dynamic = "force-dynamic";

export default async function Day9Page() {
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
  // Stage 5 (Demo) unlocks only once Stage 4 (Marketing, Days 7–8) is complete.
  if (getStageStatus(5, girl.dayProgress) === "locked") redirect("/journey");

  const brandName =
    deriveBrandName({ name: girl.brand?.name, description: girl.brand?.description }) ??
    "your brand";
  const quote = pickQuote(girl.displayId);

  // ── Her pitch (written here on Day 9) + booth prep for launch ──
  const bullets = hydratePitchBullets(girl.brand?.pitchBullets);
  const tagline = girl.brand?.tagline ?? "";
  const initialChecklist = hydrateChecklist(girl.brand?.demoChecklist);
  const ctx = buildPromptContext(girl);

  const day9 = girl.dayProgress.find((p) => p.day === 9);
  const isLaunched = day9?.status === "COMPLETED";

  return (
    <div className="relative space-y-5">
      <StickerDeco variant="journey" />
      <div className="relative z-10">
        <Link
          href="/journey"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to Journey
        </Link>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--pink-berry)]">
          Stage 5 · Day 9 · Demo
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 9 —{" "}
          <span className="italic text-[var(--pink-cherry)]">launch day</span>
        </h1>
      </div>

      <Day9View
        brandName={brandName}
        quote={quote}
        bullets={bullets}
        tagline={tagline}
        initialChecklist={initialChecklist}
        ctx={ctx}
        isLaunched={isLaunched}
      />
    </div>
  );
}
