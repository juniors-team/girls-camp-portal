"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

type Result = { error: string } | { ok: true };

const editSchema = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  description: z.string().trim().max(400).optional(),
  targetAudience: z.string().trim().max(300).optional(),
  brandStory: z.string().trim().max(500).optional(),
  tagline: z.string().trim().max(120).optional(),
});

/**
 * Edit one or more fields on the girl's Brand row. Used by the
 * /brand page's inline-edit affordances. Only girls editing their
 * OWN brand can call this (session check).
 */
export async function editBrandFieldsAction(
  patch: Record<string, string>
): Promise<Result> {
  const session = await getSession();
  if (!session || session.userType !== "girl") {
    return { error: "Not signed in." };
  }
  const parsed = editSchema.safeParse(patch);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      error: first?.message ?? "Couldn't save — check the value.",
    };
  }
  // Strip any undefined keys so we only touch what was sent.
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (typeof v === "string") data[k] = v;
  }
  if (Object.keys(data).length === 0) return { ok: true };

  await prisma.brand.update({
    where: { girlId: session.userId },
    data,
  });
  return { ok: true };
}
