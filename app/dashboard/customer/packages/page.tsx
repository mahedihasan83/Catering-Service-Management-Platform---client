import type { Metadata } from "next";
import { Suspense } from "react";

import { PackageExplorer } from "@/components/packages/package-explorer";
import { PackageGridSkeleton } from "@/components/site/package-card";

export const metadata: Metadata = {
  title: "Explore Packages",
};

export default function CustomerPackagesPage() {
  return (
    <div className="-mx-4 sm:-mx-6 lg:-mx-8">
      <div className="border-b border-border/70 bg-card/50 px-4 py-5 sm:px-6 lg:px-8">
        <span className="eyebrow">
          <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> Explore packages
        </span>
        <h2 className="mt-2 font-heading text-2xl font-medium text-foreground sm:text-3xl">
          Find your next <span className="text-primary italic">crowd-pleaser.</span>
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Search verified menus, filter by category and price, and tap the heart to save packages to your wishlist.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="container-x py-12">
            <div className="h-44 animate-pulse rounded-[1.75rem] bg-muted/70" />
            <div className="mt-8">
              <PackageGridSkeleton count={6} />
            </div>
          </div>
        }
      >
        <PackageExplorer />
      </Suspense>
    </div>
  );
}
