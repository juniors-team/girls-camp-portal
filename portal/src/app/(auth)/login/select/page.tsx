import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { GirlPicker } from "./picker";
import { getActivePeriod } from "@/lib/periods";

type SP = Promise<{ squad?: string }>;

export default async function SelectGirl({ searchParams }: { searchParams: SP }) {
  const params = await searchParams;
  const rawSquad = params.squad?.trim();
  if (!rawSquad) redirect("/login");

  // Case-insensitive squad lookup — fetch the small list and filter in JS
  // (SQLite/libSQL Prisma doesn't support `mode: "insensitive"`).
  const allSquads = await prisma.squad.findMany();
  const squad = allSquads.find((s) => s.name.toLowerCase() === rawSquad.toLowerCase());
  if (!squad) redirect("/login");

  const activePeriod = await getActivePeriod(prisma);
  if (!activePeriod) redirect("/login");

  const girls = await prisma.girl.findMany({
    where: {
      slot: { squadId: squad.id },
      periodId: activePeriod.id,
    },
    orderBy: [{ displayId: "asc" }],
    select: {
      id: true,
      firstName: true,
      age: true,
      displayId: true,
    },
  });

  if (girls.length === 0) redirect("/login");

  return <GirlPicker girls={girls} squadName={squad.name} />;
}
