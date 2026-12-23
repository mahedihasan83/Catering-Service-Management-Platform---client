import type { Metadata } from "next";

import { CustomerWishlistClient } from "@/components/customer/wishlist-client";

export const metadata: Metadata = {
  title: "My Wishlist",
};

export default function CustomerWishlistPage() {
  return <CustomerWishlistClient />;
}
