import type { Metadata } from "next";

import { CustomerBookingsClient } from "@/components/customer/bookings-client";

export const metadata: Metadata = {
  title: "My Bookings",
};

export default function CustomerBookingsPage() {
  return <CustomerBookingsClient />;
}
