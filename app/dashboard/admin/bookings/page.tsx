import type { Metadata } from "next";

import { AdminBookingsClient } from "@/components/admin/bookings-client";

export const metadata: Metadata = {
  title: "All Bookings",
};

export default function AdminBookingsPage() {
  return <AdminBookingsClient />;
}
