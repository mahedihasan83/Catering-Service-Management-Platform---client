import { redirect } from "next/navigation";

import { getDashboardPath, getServerSession } from "@/lib/session";

export default async function DashboardIndexPage() {
  const session = await getServerSession();

  if (!session?.user) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard")}`);
  }

  redirect(getDashboardPath(session.user.role));
}
