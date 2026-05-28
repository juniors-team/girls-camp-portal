"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createSession, destroySession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";
import { SQUAD_DISPLAY_AR } from "@/lib/types";
import { getActivePeriod, getPeriodStatus } from "@/lib/periods";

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

const adminLoginSchema = z.object({
  email: z.string().email().transform((s) => s.trim().toLowerCase()),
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

  const activePeriod = await getActivePeriod(prisma);
  if (!activePeriod) {
    return { error: "No camp is running today. Check back when camp starts." };
  }

  const girlCount = await prisma.girl.count({
    where: {
      slot: { squadId: match.id },
      periodId: activePeriod.id,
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

export async function logout() {
  await destroySession();
  redirect("/login");
}
