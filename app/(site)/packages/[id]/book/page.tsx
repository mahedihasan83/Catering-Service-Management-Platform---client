import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BookingRequestClient } from "@/components/packages/booking-request-client";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Request a Booking",
  description: "Share your event details and request this catering package.",
};

export default async function BookPackagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession();

  if (!session?.user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/packages/${id}/book`)}`);
  }

  if (session.user.role !== "customer") {
    redirect("/unauthorized");
  }

  return (
    <BookingRequestClient
      packageId={id}
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        phone: session.user.phone,
        address: session.user.address,
      }}
    />
  );
}
