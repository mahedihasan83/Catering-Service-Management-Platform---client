import type { Metadata } from "next";

import { ManagerPackagesClient } from "@/components/manager/packages-client";

export const metadata: Metadata = {
  title: "My Packages",
};

export default function ManagerPackagesPage() {
  return <ManagerPackagesClient />;
}
