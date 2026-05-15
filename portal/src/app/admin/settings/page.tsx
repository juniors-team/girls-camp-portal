import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { ChangePasswordForm } from "./form";

export const metadata = { title: "Settings — Founders Club Admin" };

export default async function AdminSettings() {
  const session = await getSession();
  if (!session || session.userType !== "admin") redirect("/admin/login");

  const admin = await prisma.admin.findUnique({
    where: { id: session.userId },
    select: { email: true, role: true, createdAt: true },
  });
  if (!admin) redirect("/admin/login");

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
              Settings
            </h1>
            <p className="text-xs text-stone-500">
              Signed in as {admin.email} ({admin.role.toLowerCase()})
            </p>
          </div>
          <LogoutButton variant="dark" />
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">Change password</h2>
          <p className="mt-1 text-sm text-stone-600 mb-5">
            You stay signed in on this device. Other devices will need the new
            password on next sign-in.
          </p>
          <ChangePasswordForm />
        </section>

        <section className="bg-white rounded-lg border border-stone-200 p-6">
          <h2 className="font-display text-lg font-semibold">Account</h2>
          <dl className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-y-2 gap-x-4 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-stone-500">
                Email
              </dt>
              <dd className="mt-0.5 font-medium">{admin.email}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-stone-500">
                Role
              </dt>
              <dd className="mt-0.5 font-medium">{admin.role}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-stone-500">
                Created
              </dt>
              <dd className="mt-0.5 font-medium">
                {admin.createdAt.toISOString().slice(0, 10)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-stone-500">
            Email + role editing comes with the squad-lead management work in
            Phase 8.
          </p>
        </section>
      </div>
    </main>
  );
}
