import type { Metadata } from "next";

import { ManagerBookingsClient } from "@/components/manager/bookings-client";

export const metadata: Metadata = {
  title: "Booking Requests",
};

export default function ManagerBookingsPage() {
  return <ManagerBookingsClient />;
}
