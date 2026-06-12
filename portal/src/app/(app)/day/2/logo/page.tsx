import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Day2LogoView } from "./view";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import {
  deriveBrandName,
  type ColorPalette,
  type LogoConfig,
} from "@/lib/day-2-types";

export const metadata = { title: "Day 2 — Logo Builder · Girls Camp" };
export const dynamic = "force-dynamic";

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}
function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

const DEFAULT_LOGO_CONFIG: LogoConfig = {
  shape: "circle",
  includesImage: false,
  imageDescription: "",
  fontStyle: "sans",
  contentType: "word",
  logoText: "",
};

export default async function Day2LogoPage() {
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

  // Hard gate: Page A's vibe image must exist.
  const vibeArtifact = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "vibe-image"
  );
  if (!vibeArtifact) redirect("/day/2");

  const colorsRaw = asObject(girl.brand?.brandColors);
  const colors: ColorPalette = {
    main: typeof colorsRaw?.main === "string" ? colorsRaw.main : "#000000",
    accent1:
      typeof colorsRaw?.accent1 === "string" ? colorsRaw.accent1 : "#000000",
    accent2:
      typeof colorsRaw?.accent2 === "string" ? colorsRaw.accent2 : "#000000",
  };

  const tone = asStringArray(girl.brand?.tone).slice(0, 3);
  const feelings = asStringArray(girl.brand?.feelingWords).slice(0, 3);

  const logoCfgRaw = asObject(girl.brand?.logoConfig);
  const initialLogoConfig: LogoConfig = logoCfgRaw
    ? {
        shape:
          (logoCfgRaw.shape as LogoConfig["shape"]) ?? DEFAULT_LOGO_CONFIG.shape,
        includesImage:
          typeof logoCfgRaw.includesImage === "boolean"
            ? logoCfgRaw.includesImage
            : DEFAULT_LOGO_CONFIG.includesImage,
        imageDescription:
          typeof logoCfgRaw.imageDescription === "string"
            ? logoCfgRaw.imageDescription
            : "",
        fontStyle:
          (logoCfgRaw.fontStyle as LogoConfig["fontStyle"]) ??
          DEFAULT_LOGO_CONFIG.fontStyle,
        contentType:
          (logoCfgRaw.contentType as LogoConfig["contentType"]) ??
          DEFAULT_LOGO_CONFIG.contentType,
        logoText:
          typeof logoCfgRaw.logoText === "string" ? logoCfgRaw.logoText : "",
      }
    : { ...DEFAULT_LOGO_CONFIG, logoText: girl.brand?.name ?? "" };

  const logo2D = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "logo-2d"
  );
  const logo3DRender = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "logo-3d-render"
  );
  const logo3D = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "logo-3d"
  );
  const extraPrint3DRender = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "extra-print-3d-render"
  );
  const extraPrint3D = girl.artifacts.find(
    (a) => a.day === 2 && a.type === "extra-print-3d"
  );

  const extraPrintDescription = girl.brand?.extraPrintChoice ?? "";

  const day2 = girl.dayProgress.find((p) => p.day === 2);
  const isLocked = day2?.status === "COMPLETED";

  return (
    <div className="relative space-y-5">
      <StickerDeco variant="day" />
      <div className="relative z-10">
        <Link
          href="/day/2"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to Brand Identity
        </Link>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--pink-berry)]">
          Stage 2 · Logo Builder
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 2 —{" "}
          <span className="italic text-[var(--pink-cherry)]">
            make it real
          </span>
        </h1>
      </div>

      <Day2LogoView
        brandName={
          deriveBrandName({
            name: girl.brand?.name,
            description: girl.brand?.description,
          }) ?? "your brand"
        }
        vibeImageUrl={vibeArtifact.url}
        colors={colors}
        tone={tone}
        feelings={feelings}
        initialLogoConfig={initialLogoConfig}
        logo2DUrl={logo2D?.url ?? null}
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
