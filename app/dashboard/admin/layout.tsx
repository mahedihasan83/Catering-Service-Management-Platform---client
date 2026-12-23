import { redirect } from "next/navigation";

import { getServerSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard/admin")}`);
  if (session.user.role !== "admin") redirect("/unauthorized");
  return <>{children}</>;
}
