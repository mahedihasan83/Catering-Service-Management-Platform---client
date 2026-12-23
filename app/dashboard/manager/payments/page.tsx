import type { Metadata } from "next";

import { ManagerPaymentsClient } from "@/components/manager/payments-client";

export const metadata: Metadata = {
  title: "Payments & Revenue",
};

export default function ManagerPaymentsPage() {
  return <ManagerPaymentsClient />;
}
