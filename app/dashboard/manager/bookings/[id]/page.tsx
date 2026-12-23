import type { Metadata } from "next";

import { ManagerBookingDetailClient } from "@/components/manager/booking-detail-client";

export const metadata: Metadata = {
  title: "Booking Details",
};

export default async function ManagerBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ManagerBookingDetailClient id={id} />;
}
