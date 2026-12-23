import type { Metadata } from "next";

import { AccountProfileClient } from "@/components/dashboard/account-profile-client";

export const metadata: Metadata = {
  title: "My Profile",
};

export default function CustomerProfilePage() {
  return <AccountProfileClient />;
}
