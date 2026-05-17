"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createSession, destroySession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getActivePeriod, getPeriodStatus } from "@/lib/periods";

const squadSubmitSchema = z.object({
  squadName: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-zA-Z][a-zA-Z\s-]*$/, "Letters only")
    .transform((s) => s.trim()),
});

const girlSelectSchema = z.object({
  girlId: z.string().cuid(),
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

  // Squads are stored canonically capitalized: "Amber", "Coral", "Mauve", etc.
  // Resolve case-insensitively for friendliness.
  const squads = await prisma.squad.findMany();
  const match = squads.find(
    (s) => s.name.toLowerCase() === parsed.data.squadName.toLowerCase()
  );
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
  // After login we always land on /dashboard — the page gates on Day 0
  // and forwards to /drop if the founder photo + meet-team haven't
  // happened yet.
  redirect("/dashboard");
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
