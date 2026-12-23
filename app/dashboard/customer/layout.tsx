import { redirect } from "next/navigation";

import { getServerSession } from "@/lib/session";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard/customer")}`);
  if (session.user.role !== "customer") redirect("/unauthorized");
  return <>{children}</>;
}
