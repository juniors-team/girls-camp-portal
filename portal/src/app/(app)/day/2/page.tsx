import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { PromptBuilder } from "@/components/prompt-builder/PromptBuilder";
import { StickerDeco } from "@/components/sticker-deco/StickerDeco";
import { getStageStatus } from "@/lib/stages";
import {
  editDay2Action,
  redoDay2Action,
  saveDay2DraftAction,
  submitDay2Action,
} from "./actions";

export const metadata = { title: "Day 2 — Brand Story · Girls Camp" };
export const dynamic = "force-dynamic";

type Day2Inputs = {
  vibe: string;
  colorDirection: string;
  voiceTone: string;
  extraDetail: string;
};

function asObject(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asStringArray(v: unknown): string[] {
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string")
    : [];
}

function extractDay2Inputs(worldDump: unknown): Day2Inputs {
  const dump = asObject(worldDump);
  const day2 = asObject(dump?.day2);
  return {
    vibe: typeof day2?.vibe === "string" ? day2.vibe : "",
    colorDirection:
      typeof day2?.colorDirection === "string" ? day2.colorDirection : "",
    voiceTone:
      typeof day2?.voiceTone === "string" ? day2.voiceTone : "",
    extraDetail:
      typeof day2?.extraDetail === "string" ? day2.extraDetail : "",
  };
}

export default async function Day2Page() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true },
  });
  if (!girl) redirect("/login");

  // Day 0 must be done; Stage 2 must be unlocked (= Day 1 COMPLETED).
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/drop");
  const stage2Status = getStageStatus(2, girl.dayProgress);
  if (stage2Status === "locked") redirect("/journey");

  const day2 = girl.dayProgress.find((p) => p.day === 2);
  const isLocked = day2?.status === "COMPLETED";

  // Hydrate inputs from worldDump.day2 (saved when she copies the prompt)
  const day2Inputs = extractDay2Inputs(girl.brand?.worldDump);
  const initialInputs: Record<string, string> = {
    vibe: day2Inputs.vibe,
    colorDirection: day2Inputs.colorDirection,
    voiceTone: day2Inputs.voiceTone,
    extraDetail: day2Inputs.extraDetail,
  };

  // Hydrate outputs from Brand columns
  const colors = asObject(girl.brand?.brandColors) as
    | { main?: string; accent1?: string; accent2?: string }
    | null;
  const voiceUses = asStringArray(girl.brand?.brandVoiceUses);
  const voiceNever = asStringArray(girl.brand?.brandVoiceNever);
  const initialOutputs: Record<string, string> = {
    colorMain: colors?.main ?? "",
    colorAccent1: colors?.accent1 ?? "",
    colorAccent2: colors?.accent2 ?? "",
    voiceUses: voiceUses.join("\n"),
    voiceNever: voiceNever.join("\n"),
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
          Stage 2 · Brand Story
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-medium leading-tight tracking-tight text-[var(--charcoal)]">
          Day 2 —{" "}
          <span className="italic text-[var(--pink-cherry)]">
            give it a face
          </span>
        </h1>
      </div>

      <PromptBuilder
        key={isLocked ? "locked" : "open"}
        dayKey="day-2"
        ctx={{
          girl: { firstName: girl.firstName, age: girl.age },
          brand: {
            name: girl.brand?.name,
            description: girl.brand?.description,
            targetAudience: girl.brand?.targetAudience,
            brandStory: girl.brand?.brandStory,
          },
        }}
        initialInputs={initialInputs}
        initialOutputs={initialOutputs}
        isLocked={isLocked}
        onSaveDraft={saveDay2DraftAction}
        onSubmit={submitDay2Action}
        onEdit={editDay2Action}
        onRedo={redoDay2Action}
      />
    </div>
  );
}
