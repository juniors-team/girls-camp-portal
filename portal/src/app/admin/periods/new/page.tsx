import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { NewPeriodForm } from "./form";

export const metadata = { title: "New period — Founders Club Admin" };

export default async function NewPeriodPage() {
  const session = await getSession();
  if (!session || session.userType !== "admin") redirect("/admin/login");

  return (
    <main className="min-h-dvh bg-stone-100">
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <Link
              href="/admin"
              className="text-xs text-stone-500 hover:text-stone-900 underline underline-offset-2"
            >
              ← Admin
            </Link>
            <h1 className="font-display text-xl font-semibold mt-1">
              New camp period
            </h1>
            <p className="text-xs text-stone-500">
              Define schedule, squads, and rosters. Activating swaps which
              period the girls see.
            </p>
          </div>
          <LogoutButton variant="dark" />
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <NewPeriodForm />
      </div>
    </main>
  );
}
