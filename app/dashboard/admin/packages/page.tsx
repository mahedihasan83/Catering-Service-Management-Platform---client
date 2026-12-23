import type { Metadata } from "next";

import { AdminPackagesClient } from "@/components/admin/packages-client";

export const metadata: Metadata = {
  title: "All Packages",
};

export default function AdminPackagesPage() {
  return <AdminPackagesClient />;
}
