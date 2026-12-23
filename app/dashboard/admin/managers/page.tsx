import type { Metadata } from "next";

import { AdminManagersClient } from "@/components/admin/managers-client";

export const metadata: Metadata = {
  title: "Managers",
};

export default function AdminManagersPage() {
  return <AdminManagersClient />;
}
