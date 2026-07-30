"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createSession, destroySession } from "@/lib/session";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { SQUAD_DISPLAY_AR } from "@/lib/types";
import { getActivePeriods, getPeriodStatus } from "@/lib/periods";

const squadSubmitSchema = z.object({
  squadName: z
    .string()
    .trim()
    .min(2)
    .max(40)
    // Allow Latin letters AND Arabic script (U+0600..U+06FF).
    .regex(/^[a-zA-Z؀-ۿ][a-zA-Z؀-ۿ\s-]*$/, "Letters only")
    .transform((s) => s.trim()),
});

const girlSelectSchema = z.object({
  girlId: z.string().min(1),
});

// Admins sign in with EITHER an email (admin@coded.kw) or a plain username
// (e.g. "mentornakhla"). Both are stored in — and looked up against —
// Admin.email, always lowercased so matching is case-insensitive.
const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(8),
});

export type LoginResult = { error: string } | { ok: true };

/**
 * Step 1 of the girl login flow: she types her squad's name (e.g., "Amber").
 * On success we redirect to /login/select?squad=Amber where she'll tap her
 * name from the squad's roster.
 */
export async function submitSquadName(
  _prev: LoginResult | null,
  formData: FormData
): Promise<LoginResult> {
  const parsed = squadSubmitSchema.safeParse({
    squadName: formData.get("squadName"),
  });
  if (!parsed.success) {
    return { error: "Squad name should only contain letters." };
  }

  // Squads are stored with English/code-friendly names ("Sidra", "Lulu",
  // "Sadu", "Thahab", "Yasmin", "Bahar"). The girl types EITHER the
  // English name or the Arabic glyph — both resolve to the same row via
  // SQUAD_DISPLAY_AR.
  const input = parsed.data.squadName.toLowerCase();
  const squads = await prisma.squad.findMany();
  const match = squads.find((s) => {
    const ar = SQUAD_DISPLAY_AR[s.name] ?? "";
    return s.name.toLowerCase() === input || ar === parsed.data.squadName;
  });
  if (!match) return { error: "Squad not found. Check the spelling." };

  // Multiple periods can run concurrently. A squad name is unique to one of
  // them, so we check the squad against EVERY active period.
  const activePeriods = await getActivePeriods(prisma);
  if (activePeriods.length === 0) {
    return { error: "No camp is running today. Check back when camp starts." };
  }

  const girlCount = await prisma.girl.count({
    where: {
      slot: { squadId: match.id },
      periodId: { in: activePeriods.map((p) => p.id) },
    },
  });
  if (girlCount === 0) {
    return { error: `${match.name} has no girls in this period.` };
  }

  redirect(`/login/select?squad=${encodeURIComponent(match.name)}`);
}

/**
 * Step 2 of the girl login flow: she tapped her name (or rather, the form
 * button carrying her girlId). Create her session and send her to the
 * dashboard.
 */
export async function selectGirl(
  _prev: LoginResult | null,
  formData: FormData
): Promise<LoginResult> {
  const parsed = girlSelectSchema.safeParse({
    girlId: formData.get("girlId"),
  });
  if (!parsed.success) return { error: "Couldn't read your pick. Try again." };

  const girl = await prisma.girl.findUnique({
    where: { id: parsed.data.girlId },
    include: { period: true },
  });
  if (!girl) return { error: "That girl is no longer on the roster." };

  await createSession({
    userType: "girl",
    userId: girl.id,
    // Archived = her period has ended (today > endDate). Upcoming periods
    // are NOT archived — the welcome flow will surface a "camp starts on X"
    // notice once that page is built.
    archived: getPeriodStatus(girl.period) === "ended",
  });
  // After login we always land on /welcome:
  //   - first-ever login (Day 0 not done) → silently forwards to /drop
  //   - returning login (Day 0 done) → shows the "Ahlan, <name>" splash
  //     with a "tap to begin" CTA that forwards to /dashboard
  redirect("/welcome");
}

export async function loginAdmin(
  _prev: LoginResult | null,
  formData: FormData
): Promise<LoginResult> {
  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Invalid email or password format." };

  const admin = await prisma.admin.findUnique({
    where: { email: parsed.data.email },
  });
  if (!admin) return { error: "Account not found." };

  const valid = await bcrypt.compare(parsed.data.password, admin.passwordHash);
  if (!valid) return { error: "Wrong password." };

  await createSession({
    userType: "admin",
    userId: admin.id,
    role: admin.role,
  });
  redirect("/admin");
}

export type ResetResult = { error: string } | { ok: true; message: string };

const adminResetSchema = z
  .object({
    email: z.string().email().transform((s) => s.trim().toLowerCase()),
    recoveryCode: z.string().min(1),
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(1),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "New password and confirmation don't match.",
    path: ["confirmPassword"],
  });

// Constant-time string compare so a wrong recovery code can't be guessed by
// timing the response.
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * Self-service admin password reset for a locked-out admin. Identity is proven
 * with a secret ADMIN_RECOVERY_CODE kept in the server env (.env) — there is no
 * email step. On a correct code we bcrypt-hash the new password and overwrite
 * Admin.passwordHash.
 *
 * Errors are intentionally generic (no "wrong code" vs "no such email") to
 * avoid leaking which part failed.
 */
export async function resetAdminPasswordWithCode(
  _prev: ResetResult | null,
  formData: FormData
): Promise<ResetResult> {
  const configuredCode = process.env.ADMIN_RECOVERY_CODE;
  if (!configuredCode || configuredCode.trim().length < 8) {
    return {
      error:
        "Password reset isn't configured. Set ADMIN_RECOVERY_CODE (8+ chars) in the server .env.",
    };
  }

  const parsed = adminResetSchema.safeParse({
    email: formData.get("email"),
    recoveryCode: formData.get("recoveryCode"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const codeOk = safeEqual(parsed.data.recoveryCode, configuredCode);
  const admin = await prisma.admin.findUnique({
    where: { email: parsed.data.email },
  });

  // Generic failure for both a wrong code and an unknown email.
  if (!codeOk || !admin) {
    return { error: "Email or recovery code is incorrect." };
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.admin.update({
    where: { id: admin.id },
    data: { passwordHash: newHash },
  });

  return {
    ok: true,
    message: "Password reset. You can now sign in with your new password.",
  };
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
