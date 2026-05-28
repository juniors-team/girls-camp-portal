import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { InlineEdit } from "./InlineEdit";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";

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
  const voiceUses = asStringArray(brand?.brandVoiceUses);
  const voiceNever = asStringArray(brand?.brandVoiceNever);
  const pitch = asStringArray(brand?.pitchBullets);

  const artifacts = await prisma.artifact.findMany({
    where: { girlId: girl.id },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="relative space-y-6">
      <StickerDeco variant="journey" />
      <header className="relative z-10">
        <Link
          href="/dashboard"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to welcome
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

      {/* Poster top — brand name + tagline + initials avatar */}
      <section className="bg-[var(--pink-soft)] border border-[rgba(229,74,98,0.18)] rounded-[22px] p-6 sm:p-8 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)] flex items-center gap-5 sm:gap-7">
        <div
          aria-hidden
          className="size-[96px] sm:size-[112px] shrink-0 rounded-2xl bg-[var(--cream)] border border-[rgba(229,74,98,0.18)] flex items-center justify-center font-display italic text-[40px] sm:text-[48px] text-[var(--pink-deep)]"
        >
          {initials(brand?.name)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--pink-deep)]">
            Your brand
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-medium leading-tight text-[var(--charcoal)] break-words">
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <PosterCard title="The vibe" unlockDay={brand?.description || feelings.length ? null : 1}>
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

        <PosterCard title="Colors" unlockDay={colors ? null : 2}>
          {colors ? (
            <div className="flex gap-3">
              {(["main", "accent1", "accent2"] as const).map((k) => {
                const c = colors[k];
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
          unlockDay={voiceUses.length || voiceNever.length ? null : 2}
        >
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

        <PosterCard title="The pitch" unlockDay={pitch.length ? null : 8}>
          {pitch.length > 0 ? (
            <ol className="space-y-1 text-sm text-[var(--charcoal)] list-decimal list-inside">
              {pitch.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ol>
          ) : null}
        </PosterCard>
      </div>

      {/* Site */}
      {(brand?.siteUrl || brand?.siteFormat) && (
        <section className="bg-[var(--sky)] border border-[rgba(229,74,98,0.18)] rounded-[22px] p-5 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--charcoal)]">
            Site
          </p>
          {brand.siteFormat && (
            <p className="mt-1 text-xs text-[var(--charcoal)]/70 capitalize">
              {brand.siteFormat}
            </p>
          )}
          {brand.siteUrl && (
            <a
              href={brand.siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block font-display text-xl underline underline-offset-4 text-[var(--charcoal)]"
            >
              {brand.siteUrl} ↗
            </a>
          )}
        </section>
      )}

      {/* Artifacts */}
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brown)]">
          Artifacts ({artifacts.length})
        </p>
        {artifacts.length === 0 ? (
          <p
            className="mt-1.5 text-sm text-[var(--charcoal)]/50 italic"
            style={{ fontFamily: "var(--font-hand)" }}
          >
            Things you make — logo, storyboard, ad — show up here.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {artifacts.map((a) => (
              <div
                key={a.id}
                className="bg-white border border-[rgba(229,74,98,0.18)] rounded-2xl p-3 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]"
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--charcoal)]/60">
                  Day {a.day} · {a.type}
                </p>
                {a.url.startsWith("data:image") || a.url.match(/\.(png|jpe?g|webp|gif)$/i) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={a.url}
                    alt={`${a.type} artifact`}
                    className="mt-2 w-full aspect-square object-cover rounded-xl border border-[rgba(229,74,98,0.18)]"
                  />
                ) : (
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-xs underline underline-offset-4"
                  >
                    Open ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PosterCard({
  title,
  unlockDay,
  children,
}: {
  title: string;
  unlockDay: number | null;
  children?: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-[rgba(229,74,98,0.18)] rounded-[22px] p-5 shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]">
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
