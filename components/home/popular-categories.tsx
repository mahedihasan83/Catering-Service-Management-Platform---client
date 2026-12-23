"use client";

import Link from "next/link";
import { ArrowUpRight, LayoutGrid, RefreshCw } from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { SafeImage } from "@/components/site/safe-image";
import { SectionHeading } from "@/components/site/section-heading";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { getCategoryImage } from "@/lib/site-data";

export function PopularCategories() {
  const { data, loading, error, reload } = useAsyncData(() => api.categories.list(), []);
  const categories = (data ?? []).slice(0, 6);

  return (
    <section className="border-y border-border/70 bg-background py-20 lg:py-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Popular categories"
            title={
              <>
                Find the right kitchen for <span className="text-primary italic">your occasion.</span>
              </>
            }
            description="From grand weddings to relaxed outdoor gatherings — browse packages by the kind of event you're planning."
          />
        </Reveal>

        <div className="mt-12">
          {loading && !data ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-56 animate-pulse rounded-[1.6rem] bg-muted" />
              ))}
            </div>
          ) : error && !data ? (
            <div className="flex flex-col items-center rounded-[1.6rem] border border-dashed border-border bg-card/70 px-6 py-12 text-center">
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button onClick={reload} variant="outline" className="mt-4 h-9 rounded-full px-4">
                <RefreshCw className="size-4" /> Retry
              </Button>
            </div>
          ) : categories.length === 0 ? (
            <div className="flex flex-col items-center rounded-[1.6rem] border border-dashed border-border bg-card/70 px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                <LayoutGrid className="size-5" />
              </span>
              <p className="mt-3 font-heading text-xl font-medium">Categories are on their way</p>
              <p className="mt-1 text-sm text-muted-foreground">Explore every package while our team sets them up.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category, index) => (
                <Reveal key={category.id} delay={(index % 3) * 0.07}>
                  <Link
                    href={`/packages?categoryId=${encodeURIComponent(category.id)}`}
                    className="group relative flex h-56 flex-col justify-end overflow-hidden rounded-[1.6rem] p-6 text-white ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_55px_-30px_rgba(24,45,35,0.65)]"
                  >
                    <SafeImage
                      src={getCategoryImage(category.name, category.image)}
                      alt={category.name}
                      className="absolute inset-0"
                      imgClassName="transition duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0f261c]/90 via-[#0f261c]/35 to-transparent" />
                    <div className="relative flex items-end justify-between gap-4">
                      <div>
                        <p className="text-[0.68rem] font-semibold tracking-[0.15em] text-gold uppercase">
                          {typeof category.packageCount === "number"
                            ? `${category.packageCount} ${category.packageCount === 1 ? "package" : "packages"}`
                            : "Catering category"}
                        </p>
                        <h3 className="mt-1 font-heading text-2xl leading-tight font-medium text-white">
                          {category.name}
                        </h3>
                        {category.description && (
                          <p className="mt-1.5 line-clamp-2 max-w-xs text-xs leading-relaxed text-white/70">
                            {category.description}
                          </p>
                        )}
                      </div>
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/25 backdrop-blur transition group-hover:bg-gold group-hover:text-sidebar-primary-foreground group-hover:ring-gold">
                        <ArrowUpRight className="size-4" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
