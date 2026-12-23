import type { Metadata } from "next";

import { CustomerPaymentsClient } from "@/components/customer/payments-client";

export const metadata: Metadata = {
  title: "Payment History",
};

export default function CustomerPaymentsPage() {
  return <CustomerPaymentsClient />;
}
