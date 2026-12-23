import type { Metadata } from "next";

import { AccountProfileClient } from "@/components/dashboard/account-profile-client";

export const metadata: Metadata = {
  title: "Admin Profile",
};

export default function AdminProfilePage() {
  return <AccountProfileClient />;
}
