"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createSession, destroySession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";

const girlLoginSchema = z.object({
  displayId: z
    .string()
    .trim()
    .regex(/^\d{1,10}$/, "ID must be 1-10 digits")
    .transform((s) => parseInt(s, 10)),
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
    displayId: formData.get("displayId"),
  });
  if (!parsed.success) {
    return { error: "ID must be a number." };
  }

  const girl = await prisma.girl.findUnique({
    where: { displayId: parsed.data.displayId },
    include: {
      slot: { include: { squad: true } },
      period: true,
    },
  });
  if (!girl) return { error: "ID not found." };

  await createSession({
    userType: "girl",
    userId: girl.id,
    archived: !girl.period.isActive,
  });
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
