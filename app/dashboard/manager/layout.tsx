import { redirect } from "next/navigation";

import { getServerSession } from "@/lib/session";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard/manager")}`);
  if (session.user.role !== "manager") redirect("/unauthorized");
  if ((session.user as { isActive?: boolean }).isActive === false) redirect("/unauthorized?reason=inactive");
  return <>{children}</>;
}
