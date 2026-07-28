import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day3View } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import { deriveBrandName } from "@/lib/day-2-types";

export const metadata = { title: "Day 3 — Make It 3D · Girls Camp" };
export const dynamic = "force-dynamic";

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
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

  // Brand Story is Stage 2 (Days 2–3). Locked until Ideation (Day 1) is done.
  const stage2Status = getStageStatus(2, girl.dayProgress);
  if (stage2Status === "locked") redirect("/journey");

  // Day 3 needs Day 2 finished (its 2D logo is the input to the 3D work).
  const day2Done = girl.dayProgress.some(
    (p) => p.day === 2 && p.status === "COMPLETED"
  );
  if (!day2Done) redirect("/day/2");

  const logo2D = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "logo-2d"
  );
  if (!logo2D) redirect("/day/2/logo");

  const feelings = asStringArray(girl.brand?.feelingWords).slice(0, 3);

  const logo3DRender = girl.artifacts.find(
    (a) => a.day === 3 && a.type === "logo-3d-render"
  );
  const logo3D = girl.artifacts.find((a) => a.day === 3 && a.type === "logo-3d");
  const extraPrint3DRender = girl.artifacts.find(
    (a) => a.day === 3 && a.type === "extra-print-3d-render"
  );
  const extraPrint3D = girl.artifacts.find(
    (a) => a.day === 3 && a.type === "extra-print-3d"
  );

  const extraPrintDescription = girl.brand?.extraPrintChoice ?? "";

  const day3 = girl.dayProgress.find((p) => p.day === 3);
  const isLocked = day3?.status === "COMPLETED";

  return (
    <div className="relative space-y-5">
      <StickerDeco variant="day" />
      <div className="relative z-10">
        <Link
          href="/day/2/logo"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to your logo
        </Link>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--pink-berry)]">
          Stage 2 · Brand Story
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 3 —{" "}
          <span className="italic text-[var(--pink-cherry)]">make it 3D</span>
        </h1>
      </div>

      <Day3View
        brandName={
          deriveBrandName({
            name: girl.brand?.name,
            description: girl.brand?.description,
          }) ?? "your brand"
        }
        logo2DUrl={logo2D.url}
        feelings={feelings}
        logo3DRenderUrl={logo3DRender?.url ?? null}
        logo3DUrl={logo3D?.url ?? null}
        initialExtraPrintDescription={extraPrintDescription}
        initialExtraPrint3DRenderUrl={extraPrint3DRender?.url ?? null}
        initialExtraPrint3DUrl={extraPrint3D?.url ?? null}
        isLocked={isLocked}
      />
    </div>
  );
}
