import { Suspense } from "react";
import type { Metadata } from "next";

import { PackageExplorer } from "@/components/packages/package-explorer";
import { PageHero } from "@/components/site/page-hero";
import { PackageGridSkeleton } from "@/components/site/package-card";

export const metadata: Metadata = {
  title: "All Catering Packages",
  description:
    "Browse all catering packages on CaterPro. Search by name, filter by category and price, and sort by price to find the perfect menu for your event.",
};

export default function PackagesPage() {
  return (
    <>
      <PageHero
        eyebrow="Catering services"
        crumbs={[{ label: "Home", href: "/" }, { label: "Catering Services" }]}
        title={
          <>
            Find a menu that fits <span className="text-primary italic">your table.</span>
          </>
        }
        description="Explore every package published by our verified catering partners. Every price is fixed per person, and every dish list is shown up front — so there are no surprises on event day."
      />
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
    </>
  );
}
