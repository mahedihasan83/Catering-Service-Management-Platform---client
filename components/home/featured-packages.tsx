"use client";

import Link from "next/link";
import { ArrowRight, RefreshCw, UtensilsCrossed } from "lucide-react";

import { PackageCard, PackageGridSkeleton } from "@/components/site/package-card";
import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";

export function FeaturedPackages() {
  const { data, loading, error, reload } = useAsyncData(
    () => api.packages.list({ featured: true, limit: 6, sort: "newest" }),
    [],
  );

  const packages = data?.items ?? [];

  return (
    <section className="py-20 lg:py-28">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Featured packages"
              title={
                <>
                  Menus our hosts are <span className="text-primary italic">talking about.</span>
                </>
              }
              description="Hand-picked catering packages from verified partners — each with a fixed per-person price and a full menu you can read before booking."
            />
            <Link
              href="/packages"
              className="group inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-full border border-primary/20 bg-card px-5 text-sm font-semibold text-primary transition hover:border-primary/40 hover:bg-secondary/60 sm:self-auto"
            >
              View all packages
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-12">
          {loading && !data ? (
            <PackageGridSkeleton count={6} />
          ) : error && !data ? (
            <div className="flex flex-col items-center justify-center rounded-[1.8rem] border border-dashed border-border bg-card/60 px-6 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                <UtensilsCrossed className="size-5" />
              </span>
              <h3 className="mt-4 font-heading text-2xl font-medium">We couldn&apos;t load the menu</h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
              <Button onClick={reload} variant="outline" className="mt-6 h-10 rounded-full px-5">
                <RefreshCw className="size-4" /> Try again
              </Button>
            </div>
          ) : packages.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[1.8rem] border border-dashed border-border bg-card/60 px-6 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground">
                <UtensilsCrossed className="size-5" />
              </span>
              <h3 className="mt-4 font-heading text-2xl font-medium">New menus are being prepared</h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Our catering partners are finalising their featured packages. Browse all services in the meantime.
              </p>
              <Button render={<Link href="/packages" />} className="mt-6 h-10 rounded-full px-5">
                Explore all packages
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg, index) => (
                <Reveal key={pkg.id} delay={(index % 3) * 0.07}>
                  <PackageCard pkg={pkg} className="h-full" />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
