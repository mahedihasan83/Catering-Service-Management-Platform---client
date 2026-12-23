import type { Metadata } from "next";

import { ManagerOverviewClient } from "@/components/manager/overview-client";

export const metadata: Metadata = {
  title: "Manager Dashboard",
};

export default function ManagerDashboardPage() {
  return <ManagerOverviewClient />;
}
