import type { Metadata } from "next";

import { PackageDetailsClient } from "@/components/packages/package-details-client";

export const metadata: Metadata = {
  title: "Catering Package Details",
  description: "View the full menu, pricing, minimum guest count and catering manager details for this package.",
};

export default async function PackageDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageDetailsClient id={id} />;
}
