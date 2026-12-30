"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Star,
  Users,
  UtensilsCrossed,
} from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { SafeImage } from "@/components/site/safe-image";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { MenuItem, Package } from "@/types";

function groupMenuItems(items: MenuItem[]): Array<{ category: string; items: MenuItem[] }> {
  const groups = new Map<string, MenuItem[]>();
  for (const item of items) {
    const key = item.category || "Menu";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return Array.from(groups.entries()).map(([category, groupItems]) => ({ category, items: groupItems }));
}

function DetailsSkeleton() {
  return (
    <div className="container-x py-10 lg:py-14">
      <div className="h-4 w-52 animate-pulse rounded-full bg-muted" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.25fr_0.75fr]">
        <div>
          <div className="aspect-[16/10] w-full animate-pulse rounded-[1.8rem] bg-muted" />
          <div className="mt-6 h-5 w-28 animate-pulse rounded-full bg-muted" />
          <div className="mt-4 h-11 w-3/4 animate-pulse rounded-full bg-muted" />
          <div className="mt-4 h-4 w-full animate-pulse rounded-full bg-muted" />
          <div className="mt-2 h-4 w-5/6 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="h-[26rem] animate-pulse rounded-[1.8rem] bg-muted" />
      </div>
    </div>
  );
}

export function PackageDetailsClient({ id }: { id: string }) {
  const { data: pkg, loading, error, reload } = useAsyncData(() => api.packages.get(id), [id]);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  const images = useMemo(() => {
    if (!pkg) return [];
    const list = [pkg.image, ...(pkg.gallery ?? [])].filter((value): value is string => Boolean(value));
    return Array.from(new Set(list));
  }, [pkg]);

  if (loading && !pkg) return <DetailsSkeleton />;

  if (error && !pkg) {
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <UtensilsCrossed className="size-6" />
        </span>
        <h1 className="mt-5 font-heading text-3xl font-medium">We couldn&apos;t open this package</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={reload} className="h-11 rounded-full px-5">
            <RefreshCw className="size-4" /> Try again
          </Button>
          <Button render={<Link href="/packages" />} variant="outline" className="h-11 rounded-full px-5">
            <ArrowLeft className="size-4" /> All packages
          </Button>
        </div>
      </div>
    );
  }

  if (!pkg) return null;

  return <PackageDetails pkg={pkg} images={images} activeImage={activeImage} setActiveImage={setActiveImage} />;
}

function PackageDetails({
  pkg,
  images,
  activeImage,
  setActiveImage,
}: {
  pkg: Package;
  images: string[];
  activeImage: string | null;
  setActiveImage: (value: string | null) => void;
}) {
  const menuGroups = groupMenuItems(pkg.menuItems ?? []);
  const manager = pkg.manager;
  const exampleGuests = Math.max(pkg.minGuests, 100);
  const menuCount = pkg.menuItems?.length ?? 0;

  return (
    <div className="pb-8">
      <div className="container-x pt-8 lg:pt-12">
        <Link
          href="/packages"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Back to all packages
        </Link>

        <div className="mt-7 grid items-start gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
          {/* Left: gallery + overview */}
          <div>
            <div className="relative overflow-hidden rounded-[1.8rem] border border-border/70 bg-secondary shadow-[0_30px_60px_-40px_rgba(24,45,35,0.55)]">
              <div className="aspect-[16/10] w-full">
                <SafeImage src={activeImage ?? images[0] ?? pkg.image} alt={pkg.name} />
              </div>
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-background/92 px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm backdrop-blur">
                  <UtensilsCrossed className="size-3.5" />
                  {pkg.category?.name ?? "Catering"}
                </span>
                {pkg.isFeatured && (
                  <span className="inline-flex items-center rounded-full bg-gold px-3 py-1.5 text-[0.68rem] font-bold tracking-[0.12em] text-sidebar-primary-foreground uppercase shadow-sm">
                    Featured
                  </span>
                )}
              </div>
              {pkg.isAvailable === false && (
                <span className="absolute top-4 right-4 rounded-full bg-destructive px-3 py-1.5 text-xs font-semibold text-white shadow-sm">
                  Currently unavailable
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-3.5 flex gap-3 overflow-x-auto pb-1">
                {images.map((image) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setActiveImage(image)}
                    aria-label="View package image"
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl ring-2 transition ${
                      (activeImage ?? images[0]) === image ? "ring-primary" : "ring-transparent hover:ring-border"
                    }`}
                  >
                    <SafeImage src={image} alt={`${pkg.name} gallery image`} />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-8">
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {manager?.businessName && (
                  <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-primary uppercase">
                    <BadgeCheck className="size-3.5" /> Verified partner
                  </span>
                )}
                {typeof pkg.avgRating === "number" && pkg.avgRating > 0 && (
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <Star className="size-3.5 fill-gold text-gold" />
                    {pkg.avgRating.toFixed(1)}
                    {pkg.reviewCount ? <span className="font-normal text-muted-foreground">({pkg.reviewCount} reviews)</span> : null}
                  </span>
                )}
                {typeof pkg.totalBookings === "number" && pkg.totalBookings > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarCheck className="size-3.5" /> {pkg.totalBookings} bookings
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-heading text-4xl leading-[1.08] font-medium tracking-[-0.03em] text-foreground sm:text-5xl">
                {pkg.name}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">{pkg.description}</p>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { icon: Users, label: "Minimum guests", value: `${pkg.minGuests}+` },
                  { icon: UtensilsCrossed, label: "Menu items", value: `${menuCount}` },
                  { icon: UtensilsCrossed, label: "Food categories", value: `${menuGroups.length}` },
                  { icon: Clock, label: "Price type", value: "Fixed" },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-border/80 bg-card px-4 py-3.5">
                    <stat.icon className="size-4 text-gold" />
                    <p className="mt-2 font-heading text-xl leading-none font-semibold text-foreground">{stat.value}</p>
                    <p className="mt-1 text-[0.68rem] font-medium tracking-wide text-muted-foreground uppercase">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Included menu */}
            <section className="mt-12" aria-labelledby="menu-heading">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="eyebrow">
                    <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> What&apos;s included
                  </span>
                  <h2 id="menu-heading" className="mt-2 font-heading text-3xl font-medium text-foreground">
                    The full menu, <span className="text-primary italic">dish by dish.</span>
                  </h2>
                </div>
                <span className="rounded-full bg-secondary px-3.5 py-1.5 text-xs font-semibold text-secondary-foreground">
                  {menuCount} {menuCount === 1 ? "item" : "items"} included
                </span>
              </div>

              {menuGroups.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-dashed border-border bg-card/70 px-5 py-8 text-center text-sm text-muted-foreground">
                  The menu for this package is being finalised. Contact the catering manager for details.
                </p>
              ) : (
                <div className="mt-7 space-y-9">
                  {menuGroups.map((group, groupIndex) => (
                    <Reveal key={group.category} delay={Math.min(groupIndex * 0.04, 0.2)}>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-heading text-xl font-medium text-foreground">{group.category}</h3>
                          <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[0.68rem] font-semibold text-gold-foreground">
                            {group.items.length}
                          </span>
                          <span className="h-px flex-1 bg-border" aria-hidden="true" />
                        </div>
                        <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                          {group.items.map((item, index) => (
                            <div
                              key={item.id || `${item.name}-${index}`}
                              className="flex gap-3.5 rounded-[1.35rem] border border-border/80 bg-card p-3.5 transition hover:border-primary/25 hover:shadow-[0_18px_35px_-28px_rgba(24,45,35,0.5)]"
                            >
                              <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-secondary">
                                {item.image ? (
                                  <SafeImage src={item.image} alt={item.name} />
                                ) : (
                                  <div className="flex size-full items-center justify-center bg-[linear-gradient(135deg,var(--gold-soft),var(--secondary))] text-gold-foreground">
                                    <UtensilsCrossed className="size-6 opacity-70" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="font-heading text-base leading-snug font-medium text-foreground">
                                    {item.name}
                                  </p>
                                  <span className="mt-0.5 shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[0.6rem] font-semibold tracking-wide text-secondary-foreground uppercase">
                                    {item.category}
                                  </span>
                                </div>
                                {item.description && (
                                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              )}
            </section>

            {pkg.additionalInfo && (
              <section className="mt-12 rounded-[1.5rem] border border-border/80 bg-secondary/40 p-6">
                <h2 className="font-heading text-xl font-medium text-foreground">Good to know</h2>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                  {pkg.additionalInfo}
                </p>
              </section>
            )}
          </div>

          {/* Right: booking card + manager */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-[1.8rem] border border-border/80 bg-card shadow-[0_28px_60px_-38px_rgba(24,45,35,0.55)]">
              <div className="border-b border-border/70 bg-secondary/40 px-6 py-5">
                <p className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Fixed package price
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="font-heading text-4xl leading-none font-semibold text-foreground">
                    {formatCurrency(pkg.pricePerPerson)}
                  </span>
                  <span className="text-sm text-muted-foreground">/ person</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Minimum {pkg.minGuests} guests · Total = price × guest count
                </p>
              </div>

              <div className="space-y-4 px-6 py-5">
                <div className="rounded-2xl bg-gold-soft/60 px-4 py-3.5">
                  <p className="text-xs font-medium text-gold-foreground">Example estimate</p>
                  <p className="mt-1 font-heading text-2xl leading-none font-semibold text-foreground">
                    {formatCurrency(pkg.pricePerPerson * exampleGuests)}
                    <span className="ml-1.5 font-sans text-xs font-normal text-muted-foreground">
                      for {exampleGuests} guests
                    </span>
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-foreground/80">
                  {[
                    "No advance payment required",
                    "Manager reviews & confirms availability",
                    "Pay the full amount after the event is served",
                    "Fixed pricing — no negotiation needed",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                      {line}
                    </li>
                  ))}
                </ul>

                {pkg.isAvailable === false ? (
                  <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    This package is currently unavailable. Explore other menus from our partners.
                  </div>
                ) : (
                  <Button
                    render={<Link href={`/packages/${pkg.id}/book`} />}
                    className="h-12 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
                  >
                    Book This Package <ArrowRight className="size-4" />
                  </Button>
                )}
                <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                  You&apos;ll describe your event on the next step. Your booking is only a request until the manager
                  accepts it.
                </p>
              </div>
            </div>

            {/* Manager card */}
            <div className="rounded-[1.8rem] border border-border/80 bg-card p-5">
              <p className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                Catered by
              </p>
              <div className="mt-3.5 flex items-center gap-3.5">
                {manager?.businessImage ? (
                  <span className="size-14 shrink-0 overflow-hidden rounded-2xl bg-secondary ring-1 ring-border">
                    <SafeImage src={manager.businessImage} alt={manager.businessName ?? manager.name} />
                  </span>
                ) : (
                  <UserAvatar
                    name={manager?.businessName || manager?.name || "CaterPro Partner"}
                    className="size-14 rounded-2xl text-base"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-heading text-lg leading-snug font-medium text-foreground">
                    {manager?.businessName || manager?.name || "CaterPro Partner"}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <BadgeCheck className="size-3.5 text-primary" /> Verified catering manager
                  </p>
                </div>
              </div>
              {manager?.businessDescription && (
                <p className="mt-3.5 text-sm leading-relaxed text-muted-foreground">{manager.businessDescription}</p>
              )}
              <div className="mt-4 space-y-2 border-t border-border/70 pt-4 text-sm">
                {manager?.contactNumber && (
                  <a
                    href={`tel:${manager.contactNumber}`}
                    className="flex items-center gap-2.5 text-foreground/80 transition hover:text-primary"
                  >
                    <Phone className="size-4 text-gold" /> {manager.contactNumber}
                  </a>
                )}
                {manager?.businessAddress && (
                  <p className="flex items-start gap-2.5 text-foreground/80">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-gold" /> {manager.businessAddress}
                  </p>
                )}
                {manager?.email && (
                  <a
                    href={`mailto:${manager.email}`}
                    className="flex items-center gap-2.5 text-foreground/80 transition hover:text-primary"
                  >
                    <Mail className="size-4 text-gold" /> {manager.email}
                  </a>
                )}
                {!manager?.contactNumber && !manager?.businessAddress && !manager?.email && (
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Building2 className="size-4" /> Contact details are shared after your request is accepted.
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
