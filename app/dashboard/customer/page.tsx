import type { Metadata } from "next";

import { CustomerOverviewClient } from "@/components/customer/overview-client";

export const metadata: Metadata = {
  title: "Customer Dashboard",
};

export default function CustomerDashboardPage() {
  return <CustomerOverviewClient />;
}
