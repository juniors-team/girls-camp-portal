"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createSession, destroySession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";

const girlLoginSchema = z.object({
  memberCode: z
    .string()
    .min(4)
    .transform((s) => s.trim().toUpperCase()),
});

const adminLoginSchema = z.object({
  email: z.string().email().transform((s) => s.trim().toLowerCase()),
  password: z.string().min(8),
});

export type LoginResult = { error: string } | { ok: true };

export async function loginGirl(
  _prev: LoginResult | null,
  formData: FormData
): Promise<LoginResult> {
  const parsed = girlLoginSchema.safeParse({
    memberCode: formData.get("memberCode"),
  });
  if (!parsed.success) {
    return { error: "Check your code format." };
  }

  const slot = await prisma.slot.findUnique({
    where: { memberCode: parsed.data.memberCode },
  });
  if (!slot) return { error: "Code not found." };

  const activePeriod = await prisma.campPeriod.findFirst({
    where: { isActive: true },
  });
  if (!activePeriod) {
    return { error: "No active camp period. Ask your squad lead." };
  }

  const girl = await prisma.girl.findUnique({
    where: {
      slotId_periodId: { slotId: slot.id, periodId: activePeriod.id },
    },
  });
  if (!girl) return { error: "Code not assigned this period." };

  await createSession({ userType: "girl", userId: girl.id });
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
