import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { PromptBuilder } from "@/components/prompt-builder/PromptBuilder";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { buildPromptContext } from "@/lib/prompt-builder/build-context";
import type { Day1WorldDump } from "@/lib/prompt-builder/types";
import {
  autosaveDay1Action,
  editDay1Action,
  redoDay1Action,
  saveDay1DraftAction,
  submitDay1Action,
} from "./actions";

export const metadata = { title: "Day 1 — Ideation · Girls Camp" };
export const dynamic = "force-dynamic";

function asWorldDump(value: unknown): Day1WorldDump | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<Day1WorldDump>;
  if (typeof v.problem !== "string" || typeof v.audience !== "string") {
    return null;
  }
  const allowedKinds = ["product", "service", "app", "community"] as const;
  type Kind = (typeof allowedKinds)[number];
  const brandKind: "" | Kind = allowedKinds.includes(v.brandKind as Kind)
    ? (v.brandKind as Kind)
    : "";
  return {
    problem: v.problem,
    audience: v.audience,
    brandKind,
    whyDifferent: typeof v.whyDifferent === "string" ? v.whyDifferent : "",
    extraDetail: typeof v.extraDetail === "string" ? v.extraDetail : "",
    ideaCount: typeof v.ideaCount === "number" ? v.ideaCount : 3,
  };
}

export default async function Day1Page() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true, artifacts: true },
  });
  if (!girl) redirect("/login");

  // Day 0 must be done before Day 1.
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");

  const day1 = girl.dayProgress.find((p) => p.day === 1);
  const isLocked = day1?.status === "COMPLETED";

  // Hydrate the form with any saved draft from worldDump.
  const dump = asWorldDump(girl.brand?.worldDump);
  const initialInputs: Record<string, string> = dump
    ? {
        problem: dump.problem,
        audience: dump.audience,
        brandKind: dump.brandKind ?? "",
        whyDifferent: dump.whyDifferent ?? "",
        extraDetail: dump.extraDetail ?? "",
        ideaCount: String(dump.ideaCount),
      }
    : {};

  const initialOutputs: Record<string, string> = {
    brandName: girl.brand?.name ?? "",
    idea: girl.brand?.description ?? "",
    targetAudience: girl.brand?.targetAudience ?? "",
    brandStory: girl.brand?.brandStory ?? "",
  };

  return (
    <div className="relative space-y-5">
      <StickerDeco variant="day" />
      <div className="relative z-10">
        <Link
          href="/journey"
          className="text-xs font-semibold text-[var(--brown)] hover:text-[var(--charcoal)] underline underline-offset-4"
        >
          ← Back to journey
        </Link>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--pink-berry)]">
          Stage 1 · Ideation
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 1 — <span className="italic text-[var(--pink-cherry)]">find your spark</span>
        </h1>
      </div>

      <PromptBuilder
        // Key resets the client component when lock state flips — after
        // a redo, this remounts with empty outputs and a clean banner
        // instead of carrying over the previous "submitted=true" state.
        key={isLocked ? "locked" : "open"}
        dayKey="day-1"
        ctx={buildPromptContext(girl)}
        initialInputs={initialInputs}
        initialOutputs={initialOutputs}
        isLocked={isLocked}
        onSaveDraft={saveDay1DraftAction}
        onAutosave={autosaveDay1Action}
        onSubmit={submitDay1Action}
        onEdit={editDay1Action}
        onRedo={redoDay1Action}
      />
    </div>
  );
}
