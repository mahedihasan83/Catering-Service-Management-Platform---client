import type { Metadata } from "next";

import { CustomerBookingDetailClient } from "@/components/customer/booking-detail-client";

export const metadata: Metadata = {
  title: "Booking Details",
};

export default async function CustomerBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerBookingDetailClient id={id} />;
}
