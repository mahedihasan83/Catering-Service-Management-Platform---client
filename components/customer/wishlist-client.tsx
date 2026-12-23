"use client";

import Link from "next/link";
import { Heart, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, ErrorState } from "@/components/dashboard/states";
import { PackageCard, PackageGridSkeleton } from "@/components/site/package-card";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/format";
import type { Package } from "@/types";

export function CustomerWishlistClient() {
  const { data, loading, error, reload, setData } = useAsyncData(() => api.customer.wishlist(), []);

  const packages = data ?? [];

  const handleToggle = async (pkg: Package) => {
    try {
      await api.customer.toggleWishlist(pkg.id);
      setData((prev) => (prev ?? []).filter((item) => item.id !== pkg.id));
      toast.success("Removed from your wishlist", { description: pkg.name });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Saved menus</p>
          <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
            Your wishlist, <span className="text-primary italic">ready when you are.</span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Shortlisted packages from verified catering partners. Tap the heart on any package to keep it here.
          </p>
        </div>
        <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
          <RefreshCw className="size-4" /> Refresh
        </Button>
      </div>

      {loading && !data ? (
        <PackageGridSkeleton count={3} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load your wishlist" message={error} onRetry={reload} />
      ) : packages.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any catering package to save it here for later."
          action={
            <Button render={<Link href="/dashboard/customer/packages" />} className="h-10 rounded-full px-5">
              Explore packages
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} wishlisted onToggleWishlist={handleToggle} className="h-full" />
          ))}
        </div>
      )}
    </div>
  );
}
