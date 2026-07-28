import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { InlineEdit } from "./InlineEdit";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { ArtifactGallery } from "@/components/artifact-gallery/ArtifactGallery";
import { buildDisplayGroups } from "@/lib/artifact-display";
import { normalizeHex } from "@/lib/day-2-types";

export const metadata = { title: "Your brand kit — Girls Camp" };
export const dynamic = "force-dynamic";

type BrandColors = { main?: string; accent1?: string; accent2?: string };

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

function asObject<T extends object>(v: unknown): T | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as T) : null;
}

function initials(name: string | null | undefined): string {
  if (!name) return "·";
  const w = name.split(/\s+/).filter(Boolean);
  if (w.length === 0) return "·";
  if (w.length === 1) return w[0].slice(0, 2).toUpperCase();
  return (w[0][0] + w[1][0]).toUpperCase();
}

export default async function BrandPage() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true },
  });
  if (!girl) redirect("/login");

  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");

  const brand = girl.brand;
  const feelings = asStringArray(brand?.feelingWords);
  const colors = asObject<BrandColors>(brand?.brandColors);
  const tone = asStringArray(brand?.tone);
  const voiceUses = asStringArray(brand?.brandVoiceUses);
  const voiceNever = asStringArray(brand?.brandVoiceNever);
  const pitch = asStringArray(brand?.pitchBullets);
  // The official link is locked on Day 6; before that, fall back to the
  // Day 5 draft so her live site is always reachable here.
  const siteLink = brand?.siteUrl ?? brand?.siteUrlDraft ?? null;

  const artifacts = await prisma.artifact.findMany({
    where: { girlId: girl.id },
    orderBy: [{ day: "asc" }, { createdAt: "asc" }],
  });
  const artifactGroups = buildDisplayGroups(artifacts);

  // Her logo, once she's made one (Day 2), replaces the initials avatar.
  const logoUrl =
    artifacts.find((a) => a.type === "logo-2d")?.url ??
    artifacts.find((a) => a.type === "logo-3d-render")?.url ??
    null;

  // Feature the ad video up top next to the brand identity. The rest of the
  // videos (if any) stay in the gallery below.
  const adVideo =
    artifactGroups.videos.find((v) => v.type === "ad-video") ??
    artifactGroups.videos[0] ??
    null;
  const galleryGroups = {
    ...artifactGroups,
    videos: artifactGroups.videos.filter((v) => v.id !== adVideo?.id),
  };

  return (
    <div className="relative">
      <StickerDeco variant="journey" />
      {/* Everything sits above the decorative stickers (z-10) so the
          shapes peek from behind, never over the words. */}
      <div className="relative z-10 space-y-4">
      <header>
        <Link
          href="/journey"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to journey
        </Link>
        <h2 className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--pink-berry)]">
          Your brand kit · so far
        </h2>
        <p
          className="mt-1.5 text-[15px] text-[var(--brown)] leading-snug max-w-md"
          style={{ fontFamily: "var(--font-hand)" }}
        >
          A poster of everything you&apos;ve built. New sections{" "}
          <i style={{ color: "var(--coral)", fontStyle: "italic" }}>unlock</i>{" "}
          as you finish each day.
        </p>
      </header>

      {/* Top row — brand + vibe + pitch stacked (left) · portrait ad video (right) */}
      <div className={adVideo ? "grid lg:grid-cols-[1fr_300px] gap-4 items-start" : ""}>
      {/* Left column — brand identity, the vibe, the pitch — stacked */}
      <div className="flex flex-col gap-4">
      {/* Poster top — brand name + tagline + initials avatar */}
      <section className="bg-[var(--pink-soft)] border border-[rgba(229,74,98,0.18)] rounded-[20px] p-5 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] flex items-center gap-4">
        <div
          aria-hidden
          className="size-[64px] sm:size-[80px] shrink-0 overflow-hidden rounded-2xl bg-[var(--cream)] border border-[rgba(229,74,98,0.18)] flex items-center justify-center font-display italic text-[28px] sm:text-[34px] text-[var(--pink-deep)]"
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="Your logo"
              className="w-full h-full object-cover"
            />
          ) : (
            initials(brand?.name)
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--pink-deep)]">
            Your brand
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl font-medium leading-tight text-[var(--charcoal)] break-words">
            <InlineEdit
              field="name"
              initial={brand?.name ?? ""}
              variant="headline"
              placeholder="✦ Name it on Day 1"
              maxLength={40}
            />
          </h1>
          {brand?.tagline ? (
            <p
              className="mt-2 text-[15px] text-[var(--brown)]"
              style={{ fontFamily: "var(--font-hand)" }}
            >
              &ldquo;{brand.tagline}&rdquo;
            </p>
          ) : (
            <p className="mt-2 text-[12px] uppercase tracking-[0.1em] text-[var(--charcoal)]/40">
              Tagline lands on Day 8
            </p>
          )}
        </div>
      </section>

      {/* The vibe — stacked under the brand */}
      <PosterCard
        title="The vibe"
        unlockDay={brand?.description || feelings.length ? null : 1}
      >
        {brand?.description ? (
          <p className="text-sm text-[var(--charcoal)] leading-relaxed">
            {brand.description}
          </p>
        ) : null}
        {feelings.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {feelings.map((f) => (
              <span
                key={f}
                className="inline-flex items-center bg-[var(--yellow)] border border-[rgba(229,74,98,0.18)] rounded-[100px] px-2.5 py-0.5 text-xs font-semibold text-[var(--charcoal)]"
              >
                {f}
              </span>
            ))}
          </div>
        ) : null}
      </PosterCard>

      {/* The pitch — sits under the vibe to fill the column */}
      <PosterCard title="The pitch" unlockDay={pitch.length ? null : 9}>
        {pitch.length > 0 ? (
          <ol className="space-y-1 text-sm text-[var(--charcoal)] list-decimal list-inside">
            {pitch.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        ) : null}
      </PosterCard>
      </div>{/* close left column */}

      {adVideo && (
        <section className="bg-white border border-[rgba(229,74,98,0.18)] rounded-[20px] p-3 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] flex flex-col">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brown)] px-1">
            Your ad
          </p>
          <video
            src={adVideo.url}
            controls
            playsInline
            className="mt-2 w-full aspect-[9/16] rounded-2xl bg-[var(--charcoal)] border border-[rgba(229,74,98,0.12)] object-contain"
          />
          <p className="mt-2 px-1 font-display text-[15px] text-[var(--charcoal)] leading-tight">
            {adVideo.caption}
            <span className="ml-2 align-middle text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pink-berry)]">
              Day {adVideo.day}
            </span>
          </p>
        </section>
      )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PosterCard title="Colors" unlockDay={colors ? null : 2}>
          {colors ? (
            <div className="flex gap-3">
              {(["main", "accent1", "accent2"] as const).map((k) => {
                const c = normalizeHex(colors[k]);
                if (!c) return null;
                return (
                  <div key={k} className="flex flex-col items-center gap-1">
                    <span
                      aria-hidden
                      className="size-14 rounded-full border border-[rgba(229,74,98,0.18)] shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]"
                      style={{ background: c }}
                    />
                    <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]/60">
                      {k}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}
        </PosterCard>

        <PosterCard
          title="Voice"
          unlockDay={tone.length || voiceUses.length || voiceNever.length ? null : 2}
        >
          {tone.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--pink-deep)]">
                How it sounds
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {tone.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center bg-[var(--mint)] border border-[rgba(229,74,98,0.18)] rounded-[100px] px-2.5 py-0.5 text-xs font-semibold text-[var(--charcoal)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
          {voiceUses.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--mint-deep)]">
                We say
              </p>
              <ul className="mt-1 space-y-0.5 text-sm text-[var(--charcoal)]">
                {voiceUses.map((v) => (
                  <li key={v}>· {v}</li>
                ))}
              </ul>
            </div>
          )}
          {voiceNever.length > 0 && (
            <div className="mt-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--coral)]">
                We never say
              </p>
              <ul className="mt-1 space-y-0.5 text-sm text-[var(--charcoal)]">
                {voiceNever.map((v) => (
                  <li key={v}>· {v}</li>
                ))}
              </ul>
            </div>
          )}
        </PosterCard>

      </div>

      {/* Site */}
      {(siteLink || brand?.siteFormat) && (
        <section className="bg-[var(--sky)] border border-[rgba(229,74,98,0.18)] rounded-[22px] p-5 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--charcoal)]">
            Site
          </p>
          {brand?.siteFormat && (
            <p className="mt-1 text-xs text-[var(--charcoal)]/70 capitalize">
              {brand.siteFormat}
            </p>
          )}
          {siteLink ? (
            <a
              href={siteLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm font-semibold underline underline-offset-4 text-[var(--pink-cherry)] break-all"
            >
              {siteLink} ↗
            </a>
          ) : (
            <p className="mt-1 text-xs text-[var(--charcoal)]/50 italic" style={{ fontFamily: "var(--font-hand)" }}>
              Your live link locks in on Day 6.
            </p>
          )}
        </section>
      )}

      {/* Artifacts — everything she made, shown as media */}
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
          Everything you made ({artifacts.length})
        </p>
        <div className="mt-3">
          <ArtifactGallery groups={galleryGroups} />
        </div>
      </section>
      </div>
    </div>
  );
}

function PosterCard({
  title,
  unlockDay,
  children,
  className = "",
}: {
  title: string;
  unlockDay: number | null;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-white border border-[rgba(229,74,98,0.18)] rounded-[22px] p-5 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] ${className}`}>
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
        {title}
      </p>
      {unlockDay !== null ? (
        <p
          className="mt-2 text-sm text-[var(--charcoal)]/40 italic"
          style={{ fontFamily: "var(--font-hand)" }}
        >
          ✦ Unlocks on Day {unlockDay}
        </p>
      ) : (
        <div className="mt-3">{children}</div>
      )}
    </section>
  );
}
