"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const schema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation don't match.",
    path: ["confirmPassword"],
  });

export type ChangePasswordResult =
  | { error: string }
  | { ok: true; message: string };

export async function changeAdminPasswordAction(
  _prev: ChangePasswordResult | null,
  formData: FormData
): Promise<ChangePasswordResult> {
  const session = await getSession();
  if (!session || session.userType !== "admin") {
    return { error: "Not authorized." };
  }

  const parsed = schema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const admin = await prisma.admin.findUnique({
    where: { id: session.userId },
  });
  if (!admin) return { error: "Admin account not found." };

  const valid = await bcrypt.compare(
    parsed.data.currentPassword,
    admin.passwordHash
  );
  if (!valid) return { error: "Current password is wrong." };

  // Reject re-using the same password
  const same = await bcrypt.compare(parsed.data.newPassword, admin.passwordHash);
  if (same) {
    return { error: "New password must be different from the current one." };
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.admin.update({
    where: { id: admin.id },
    data: { passwordHash: newHash },
  });

  return { ok: true, message: "Password updated. Use the new password next sign-in." };
}
