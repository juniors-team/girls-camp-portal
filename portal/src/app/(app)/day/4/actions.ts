"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { z } from "zod";
import { encryptSecret, secretsEnabled } from "@/lib/secrets";
import {
  normalizeLovablePlan,
  MAX_LOVABLE_PAGES,
  PAGE_NAME_MAX,
  PAGE_DESC_MAX,
  type LovablePlan,
} from "@/lib/lovable";

type Result = { error: string } | { ok: true };

// ── Lovable page plan ──

const lovablePageSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.string().min(1).max(40),
  name: z.string().trim().max(PAGE_NAME_MAX).default(""),
  description: z.string().trim().max(PAGE_DESC_MAX).default(""),
});

const lovablePlanSchema = z.object({
  pages: z.array(lovablePageSchema).max(MAX_LOVABLE_PAGES),
});

/**
 * Save her Lovable page plan (Brand.lovablePlan). Debounced client-side, so
 * fired on every change. Marks Day 4 in progress the moment she starts.
 */
export async function saveLovablePlanAction(payload: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = lovablePlanSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Couldn't save your pages." };
  }
  const plan: LovablePlan = normalizeLovablePlan(parsed.data);
  const json = plan as unknown as Prisma.InputJsonValue;
  await prisma.brand.upsert({
    where: { girlId: session.userId },
    update: { lovablePlan: json },
    create: { girlId: session.userId, lovablePlan: json },
  });
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 4 } },
    update: { status: "IN_PROGRESS" },
    create: { girlId: session.userId, day: 4, status: "IN_PROGRESS" },
  });
  return { ok: true };
}

// ── Gmail creation (only when her squad's createsEmail is on) ──

// She types a local part; the UI appends @gmail.com. Accept either, then
// normalize to a lowercase gmail.com address.
const gmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Type the email address.")
    .max(120),
  // Empty password = "leave what's saved" (she may set email first).
  password: z.string().max(200).default(""),
});

function normalizeGmail(input: string): string | null {
  const raw = input.trim().toLowerCase();
  const local = raw.includes("@") ? raw.split("@")[0] : raw;
  // Gmail local-part rules (loose): letters, numbers, dots; 3+ chars.
  if (!/^[a-z0-9](\.?[a-z0-9]){2,}$/.test(local)) return null;
  return `${local}@gmail.com`;
}

/**
 * Save the girl's self-created Gmail address + password. The password is
 * ENCRYPTED at rest so an admin can recover it; it is never returned to the
 * girl (she only ever sees it masked). Guarded: her squad must have
 * createsEmail on, and a valid encryption key must be configured.
 */
export async function saveGmailAction(payload: unknown): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { slot: true },
  });
  if (!girl) return { error: "We couldn't find your account." };

  const periodSquad = await prisma.periodSquad.findUnique({
    where: {
      periodId_squadId: { periodId: girl.periodId, squadId: girl.slot.squadId },
    },
  });
  if (!periodSquad?.createsEmail) {
    return { error: "The email step isn't turned on for your squad." };
  }
  if (!secretsEnabled()) {
    return {
      error:
        "Saving passwords isn't set up yet — ask your camp lead to finish setup.",
    };
  }

  const parsed = gmailSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the details." };
  }
  const email = normalizeGmail(parsed.data.email);
  if (!email) {
    return {
      error:
        "That email doesn't look right — use letters, numbers and dots (like mybrand.co).",
    };
  }

  const data: { lovableEmail: string; lovablePasswordEnc?: string } = {
    lovableEmail: email,
  };
  const pw = parsed.data.password;
  if (pw.trim()) {
    if (pw.length < 8) {
      return { error: "Make your password at least 8 characters." };
    }
    try {
      data.lovablePasswordEnc = encryptSecret(pw);
    } catch {
      return { error: "Couldn't save your password securely. Try again." };
    }
  }

  await prisma.girl.update({ where: { id: girl.id }, data });
  return { ok: true };
}

// ── Submit / edit / redo ──

/**
 * Finish Day 4. Requires a page plan; if her squad creates emails, requires a
 * saved Gmail too. Flips DayProgress(day=4) to COMPLETED, unlocking Day 5.
 */
export async function submitDay4FoundationAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, slot: true },
  });
  if (!girl) return { error: "We couldn't find your account." };

  const plan = normalizeLovablePlan(girl.brand?.lovablePlan);
  if (plan.pages.length === 0) {
    return { error: "Pick at least one page for your site first." };
  }

  const periodSquad = await prisma.periodSquad.findUnique({
    where: {
      periodId_squadId: { periodId: girl.periodId, squadId: girl.slot.squadId },
    },
  });
  if (periodSquad?.createsEmail && !girl.lovableEmail) {
    return { error: "Create your Gmail first — that's your Lovable login." };
  }

  const now = new Date();
  await prisma.dayProgress.upsert({
    where: { girlId_day: { girlId: session.userId, day: 4 } },
    update: { status: "COMPLETED", completedAt: now },
    create: {
      girlId: session.userId,
      day: 4,
      status: "COMPLETED",
      completedAt: now,
    },
  });
  return { ok: true };
}

/** Reopen Day 4 without clearing anything. */
export async function editDay4FoundationAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.dayProgress.update({
    where: { girlId_day: { girlId: session.userId, day: 4 } },
    data: { status: "IN_PROGRESS", completedAt: null },
  });
  return { ok: true };
}

/**
 * Start Day 4 over — clears the page plan only. Her Gmail + all earlier work
 * stay (we never wipe an account she created).
 */
export async function redoDay4FoundationAction(): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { girlId: session.userId },
      data: { lovablePlan: Prisma.DbNull },
    });
    await tx.dayProgress.update({
      where: { girlId_day: { girlId: session.userId, day: 4 } },
      data: { status: "IN_PROGRESS", completedAt: null },
    });
  });
  return { ok: true };
}
