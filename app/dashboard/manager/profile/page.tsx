import type { Metadata } from "next";

import { BusinessProfileClient } from "@/components/manager/business-profile-client";

export const metadata: Metadata = {
  title: "Business Profile",
};

export default function ManagerProfilePage() {
  return <BusinessProfileClient />;
}
