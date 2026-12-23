"use client";

import Link from "next/link";
import { ArrowUpRight, Heart, Star, Users, UtensilsCrossed } from "lucide-react";

import { SafeImage } from "@/components/site/safe-image";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Package } from "@/types";

export function PackageCard({
  pkg,
  wishlisted,
  onToggleWishlist,
  className,
}: {
  pkg: Package;
  wishlisted?: boolean;
  onToggleWishlist?: (pkg: Package) => void;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-border/80 bg-card shadow-[0_1px_0_rgba(24,45,35,0.03)] transition duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-[0_28px_55px_-32px_rgba(24,45,35,0.5)]",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary">
        <Link href={`/packages/${pkg.id}`} aria-label={`View ${pkg.name}`} className="block size-full">
          <SafeImage
            src={pkg.image}
            alt={pkg.name}
            imgClassName="transition duration-700 ease-out group-hover:scale-[1.06]"
          />
        </Link>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3.5">
          <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-background/92 px-3 py-1.5 text-[0.7rem] font-semibold tracking-wide text-primary shadow-sm backdrop-blur">
            <UtensilsCrossed className="size-3" />
            {pkg.category?.name ?? "Catering"}
          </span>
          {onToggleWishlist && (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                onToggleWishlist(pkg);
              }}
              aria-label={wishlisted ? `Remove ${pkg.name} from wishlist` : `Save ${pkg.name} to wishlist`}
              aria-pressed={Boolean(wishlisted)}
              className={cn(
                "pointer-events-auto inline-flex size-9 items-center justify-center rounded-full bg-background/92 shadow-sm backdrop-blur transition hover:scale-105",
                wishlisted ? "text-terracotta" : "text-foreground/60 hover:text-terracotta",
              )}
            >
              <Heart className={cn("size-4", wishlisted && "fill-current")} />
            </button>
          )}
        </div>
        {pkg.isFeatured && (
          <span className="absolute bottom-3.5 left-3.5 rounded-full bg-gold px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.12em] text-sidebar-primary-foreground uppercase shadow-sm">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {pkg.manager?.businessName && (
          <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            by {pkg.manager.businessName}
          </p>
        )}
        <h3 className="mt-1.5 font-heading text-[1.35rem] leading-snug font-medium text-foreground">
          <Link href={`/packages/${pkg.id}`} className="transition hover:text-primary">
            {pkg.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {pkg.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-primary/70" />
            Min. {pkg.minGuests} guests
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UtensilsCrossed className="size-3.5 text-primary/70" />
            {pkg.menuItems?.length ?? 0} menu items
          </span>
          {typeof pkg.avgRating === "number" && pkg.avgRating > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
              <Star className="size-3.5 fill-gold text-gold" />
              {pkg.avgRating.toFixed(1)}
              {pkg.reviewCount ? <span className="font-normal text-muted-foreground">({pkg.reviewCount})</span> : null}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border/80 pt-4">
          <div>
            <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Per person
            </p>
            <p className="mt-0.5 font-heading text-2xl leading-none font-semibold text-foreground">
              {formatCurrency(pkg.pricePerPerson)}
            </p>
          </div>
          <Link
            href={`/packages/${pkg.id}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-sm font-semibold text-secondary-foreground transition group-hover:bg-primary group-hover:text-primary-foreground"
          >
            View Details
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function PackageCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-border/70 bg-card">
      <div className="aspect-[4/3] w-full animate-pulse bg-muted" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="h-3 w-24 animate-pulse rounded-full bg-muted" />
        <div className="h-6 w-3/4 animate-pulse rounded-full bg-muted" />
        <div className="h-4 w-full animate-pulse rounded-full bg-muted" />
        <div className="h-4 w-5/6 animate-pulse rounded-full bg-muted" />
        <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-4">
          <div className="h-8 w-24 animate-pulse rounded-full bg-muted" />
          <div className="h-10 w-28 animate-pulse rounded-full bg-muted" />
        </div>
      </div>
    </div>
  );
}

export function PackageGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <PackageCardSkeleton key={index} />
      ))}
    </div>
  );
}
