import { redirect } from "next/navigation";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getServerSession } from "@/lib/session";
import type { Role } from "@/types";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();

  if (!session?.user) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard")}`);
  }

  const user = session.user;
  const role = ((user.role as Role | undefined) ?? "customer") as Role;

  // Deactivated manager accounts cannot use the workspace
  if (role === "manager" && (user as { isActive?: boolean }).isActive === false) {
    redirect("/unauthorized?reason=inactive");
  }

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role,
      }}
    >
      {children}
    </DashboardShell>
  );
}
