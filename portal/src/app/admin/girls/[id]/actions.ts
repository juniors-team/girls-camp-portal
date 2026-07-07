"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { pathFromPublicUrl, deletePhoto } from "@/lib/supabase";

const renamePayloadSchema = z.object({
  girlId: z.string().min(1),
  firstName: z.string().trim().min(1, "First name is required.").max(60),
  // Empty last name is allowed — stored as null.
  lastName: z
    .string()
    .trim()
    .max(60)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
});

export type RenameGirlResult = { error: string } | { ok: true; message: string };

/**
 * Update a girl's first/last name. Identity only — slot, squad, period,
 * displayId and all her work are untouched.
 */
export async function renameGirlAction(
  _prev: RenameGirlResult | null,
  formData: FormData
): Promise<RenameGirlResult> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    return { error: "Not authorized." };
  }

  let parsed: z.infer<typeof renamePayloadSchema>;
  try {
    parsed = renamePayloadSchema.parse({
      girlId: formData.get("girlId"),
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName") ?? "",
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { error: e.issues[0]?.message ?? "Invalid name." };
    }
    return { error: "Invalid form data." };
  }

  const girl = await prisma.girl.findUnique({
    where: { id: parsed.girlId },
    select: { id: true },
  });
  if (!girl) return { error: "Girl not found." };

  await prisma.girl.update({
    where: { id: parsed.girlId },
    data: { firstName: parsed.firstName, lastName: parsed.lastName },
  });

  revalidatePath(`/admin/girls/${parsed.girlId}`);
  return { ok: true, message: "Name updated." };
}

const movePayloadSchema = z.object({
  girlId: z.string().min(1),
  targetSquadId: z.string().min(1),
});

export type MoveGirlResult = { error: string } | { ok: true; message: string };

/**
 * Move a girl to a different squad within her own period. She gets a fresh
 * slot in the target squad (next open position + a matching memberCode), and
 * her old slot is removed if no other girl (any period) still holds it. Her
 * displayId — the thing she logs in with — never changes; only her squad and
 * printed slot code do.
 *
 * The target squad must already be part of her period (have a PeriodSquad row).
 */
export async function moveGirlToSquadAction(
  _prev: MoveGirlResult | null,
  formData: FormData
): Promise<MoveGirlResult> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    return { error: "Not authorized." };
  }

  let parsed: z.infer<typeof movePayloadSchema>;
  try {
    parsed = movePayloadSchema.parse({
      girlId: formData.get("girlId"),
      targetSquadId: formData.get("targetSquadId"),
    });
  } catch {
    return { error: "Pick a squad to move her to." };
  }

  const girl = await prisma.girl.findUnique({
    where: { id: parsed.girlId },
    include: { slot: { include: { squad: true } } },
  });
  if (!girl) return { error: "Girl not found." };

  if (girl.slot.squadId === parsed.targetSquadId) {
    return { error: "She's already in that squad." };
  }

  // Target squad must be part of her period.
  const targetPeriodSquad = await prisma.periodSquad.findUnique({
    where: {
      periodId_squadId: {
        periodId: girl.periodId,
        squadId: parsed.targetSquadId,
      },
    },
    include: { squad: true },
  });
  if (!targetPeriodSquad) {
    return { error: "That squad isn't part of this period." };
  }

  const oldSlotId = girl.slotId;
  const targetSquad = targetPeriodSquad.squad;

  await prisma.$transaction(async (tx) => {
    const lastSlot = await tx.slot.findFirst({
      where: { squadId: targetSquad.id },
      orderBy: { position: "desc" },
      select: { position: true },
    });
    const nextPosition = (lastSlot?.position ?? 0) + 1;
    const memberCode = `${targetSquad.name.toUpperCase()}-${String(
      nextPosition
    ).padStart(2, "0")}`;

    const newSlot = await tx.slot.create({
      data: {
        squadId: targetSquad.id,
        position: nextPosition,
        memberCode,
      },
    });

    await tx.girl.update({
      where: { id: girl.id },
      data: { slotId: newSlot.id },
    });

    // Drop the old slot only if no other girl (any period) still holds it.
    const remaining = await tx.girl.count({ where: { slotId: oldSlotId } });
    if (remaining === 0) {
      await tx.slot.delete({ where: { id: oldSlotId } });
    }
  });

  revalidatePath(`/admin/girls/${girl.id}`);
  return {
    ok: true,
    message: `Moved to ${targetSquad.name}.`,
  };
}

/**
 * Permanently delete a girl and everything that hangs off her: brand,
 * artifacts, day progress, prompt history. If her slot has no other girls
 * across any period, the (now empty) slot is removed too so its memberCode
 * frees up. Best-effort cleanup of her founder photo + artifact photos from
 * Supabase Storage.
 *
 * Redirects back to her period's roster on success.
 */
export async function deleteGirlAction(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    redirect("/admin/login");
  }

  const girlId = formData.get("girlId");
  if (typeof girlId !== "string" || girlId.length === 0) {
    redirect("/admin");
  }

  const girl = await prisma.girl.findUnique({
    where: { id: girlId as string },
    select: {
      id: true,
      slotId: true,
      periodId: true,
      photoUrl: true,
      artifacts: { select: { url: true } },
    },
  });
  if (!girl) redirect("/admin");

  // Collect Supabase-hosted photo paths to clean up after the DB delete.
  const photoUrls = [
    girl.photoUrl,
    ...girl.artifacts.map((a) => a.url),
  ].filter((u): u is string => typeof u === "string" && u.length > 0);

  await prisma.$transaction(async (tx) => {
    await tx.promptHistory.deleteMany({ where: { girlId: girl.id } });
    await tx.dayProgress.deleteMany({ where: { girlId: girl.id } });
    await tx.artifact.deleteMany({ where: { girlId: girl.id } });
    await tx.brand.deleteMany({ where: { girlId: girl.id } });
    await tx.girl.delete({ where: { id: girl.id } });

    // Drop the slot only if no other girl (any period) still holds it.
    const remaining = await tx.girl.count({ where: { slotId: girl.slotId } });
    if (remaining === 0) {
      await tx.slot.delete({ where: { id: girl.slotId } });
    }
  });

  // Best-effort storage cleanup — never block the redirect on it.
  for (const url of photoUrls) {
    const path = pathFromPublicUrl(url.split("?")[0]);
    if (path) await deletePhoto(path);
  }

  redirect(`/admin/periods/${girl.periodId}/girls`);
}

/**
 * Permanently delete several girls at once from the period roster. Same
 * cascade + slot/photo cleanup as {@link deleteGirlAction}, applied to each
 * selected girl. Redirects back to the period roster the request came from.
 */
export async function deleteGirlsBulkAction(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    redirect("/admin/login");
  }

  const periodId = formData.get("periodId");
  const rawIds = formData.get("girlIds");
  const backTo =
    typeof periodId === "string" && periodId.length > 0
      ? `/admin/periods/${periodId}/girls`
      : "/admin";

  if (typeof rawIds !== "string" || rawIds.length === 0) {
    redirect(backTo);
  }

  // Comma-separated cuids from the client (hidden field).
  const girlIds = (rawIds as string)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (girlIds.length === 0) redirect(backTo);

  const girls = await prisma.girl.findMany({
    where: { id: { in: girlIds } },
    select: {
      id: true,
      slotId: true,
      photoUrl: true,
      artifacts: { select: { url: true } },
    },
  });
  if (girls.length === 0) redirect(backTo);

  const photoUrls = girls
    .flatMap((g) => [g.photoUrl, ...g.artifacts.map((a) => a.url)])
    .filter((u): u is string => typeof u === "string" && u.length > 0);

  const ids = girls.map((g) => g.id);
  const slotIds = [...new Set(girls.map((g) => g.slotId))];

  await prisma.$transaction(async (tx) => {
    await tx.promptHistory.deleteMany({ where: { girlId: { in: ids } } });
    await tx.dayProgress.deleteMany({ where: { girlId: { in: ids } } });
    await tx.artifact.deleteMany({ where: { girlId: { in: ids } } });
    await tx.brand.deleteMany({ where: { girlId: { in: ids } } });
    await tx.girl.deleteMany({ where: { id: { in: ids } } });

    // Drop each freed slot only if no other girl (any period) still holds it.
    for (const slotId of slotIds) {
      const remaining = await tx.girl.count({ where: { slotId } });
      if (remaining === 0) {
        await tx.slot.delete({ where: { id: slotId } });
      }
    }
  });

  // Best-effort storage cleanup — never block the redirect on it.
  for (const url of photoUrls) {
    const path = pathFromPublicUrl(url.split("?")[0]);
    if (path) await deletePhoto(path);
  }

  redirect(backTo);
}
