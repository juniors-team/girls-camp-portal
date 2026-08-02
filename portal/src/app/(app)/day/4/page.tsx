import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day4FoundationView } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import { deriveBrandName, readColorPalette } from "@/lib/day-2-types";
import { normalizeBrandKind, type BrandKind } from "@/lib/day-3-types";
import { normalizeLovablePlan, type LovablePlan } from "@/lib/lovable";
import { secretsEnabled } from "@/lib/secrets";

export const metadata = { title: "Day 4 — Build the Foundation · Girls Camp" };
export const dynamic = "force-dynamic";

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

export default async function Day4Page() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true, artifacts: true, slot: true },
  });
  if (!girl) redirect("/login");

  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");
  const stage3Status = getStageStatus(3, girl.dayProgress);
  if (stage3Status === "locked") redirect("/journey");

  const day3Done = girl.dayProgress.some(
    (p) => p.day === 3 && p.status === "COMPLETED"
  );
  if (!day3Done) redirect("/day/3");

  // ── Recap data from Days 1+2 ──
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

  // ── Brand kind from Day 1 worldDump (drives which page pills show first) ──
  const worldDump = asObject(girl.brand?.worldDump);
  const brandKind: BrandKind | null = normalizeBrandKind(
    typeof worldDump?.brandKind === "string" ? worldDump.brandKind : null
  );

  // ── Lovable page plan ──
  const initialPlan: LovablePlan = normalizeLovablePlan(girl.brand?.lovablePlan);

  // ── Does her squad create emails in the portal? ──
  const periodSquad = await prisma.periodSquad.findUnique({
    where: {
      periodId_squadId: { periodId: girl.periodId, squadId: girl.slot.squadId },
    },
    select: { createsEmail: true },
  });
  const emailStepOn = Boolean(periodSquad?.createsEmail);

  const day4 = girl.dayProgress.find((p) => p.day === 4);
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
          Stage 3 · Day 4 · Foundation
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 4 —{" "}
          <span className="italic text-[var(--pink-cherry)]">
            build the foundation
          </span>
        </h1>
      </div>

      <Day4FoundationView
        brandName={brandName}
        vibeImageUrl={vibeImage}
        logo2DUrl={logo2D}
        colors={colors}
        tone={tone}
        brandKind={brandKind}
        initialPlan={initialPlan}
        emailStepOn={emailStepOn}
        secretsReady={secretsEnabled()}
        initialEmail={girl.lovableEmail ?? ""}
        hasPassword={Boolean(girl.lovablePasswordEnc)}
        ctx={ctx}
        isLocked={isLocked}
      />
    </div>
  );
}
