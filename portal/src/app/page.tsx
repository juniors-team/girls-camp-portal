import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export default async function Home() {
  const session = await getSession();
  if (session?.userType === "girl") redirect("/dashboard");
  if (session?.userType === "admin") redirect("/admin");
  redirect("/login");
}
