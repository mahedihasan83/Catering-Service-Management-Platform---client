import type { Metadata } from "next";

import { AdminCategoriesClient } from "@/components/admin/categories-client";

export const metadata: Metadata = {
  title: "Categories",
};

export default function AdminCategoriesPage() {
  return <AdminCategoriesClient />;
}
