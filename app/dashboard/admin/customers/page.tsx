import type { Metadata } from "next";

import { AdminCustomersClient } from "@/components/admin/customers-client";

export const metadata: Metadata = {
  title: "Customers",
};

export default function AdminCustomersPage() {
  return <AdminCustomersClient />;
}
