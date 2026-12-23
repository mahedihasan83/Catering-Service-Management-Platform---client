import type { Metadata } from "next";

import { AdminTransactionsClient } from "@/components/admin/transactions-client";

export const metadata: Metadata = {
  title: "Transactions",
};

export default function AdminTransactionsPage() {
  return <AdminTransactionsClient />;
}
