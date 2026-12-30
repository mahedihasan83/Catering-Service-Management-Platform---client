"use client";

import { Quote, Star } from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import { UserAvatar } from "@/components/user-avatar";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function Testimonials() {
  const { data, loading, error } = useAsyncData(() => api.testimonials.list(6), []);
  const testimonials = data ?? [];

  return (
    <section className="border-y border-border/70 bg-secondary/40 py-20 lg:py-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Words from the table"
            title={
              <>
                Real reviews from <span className="text-primary italic">real events.</span>
              </>
            }
            description="Only customers with a completed and paid booking can leave a review — so every word here comes from an event we helped serve."
          />
        </Reveal>

        <div className="mt-12">
          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-52 animate-pulse rounded-[1.6rem] bg-muted" />
              ))}
            </div>
          ) : error ? (
            <p className="rounded-[1.6rem] border border-dashed border-border bg-card/70 px-6 py-10 text-center text-sm text-muted-foreground">
              Reviews are taking a short break. Please check back soon.
            </p>
          ) : testimonials.length === 0 ? (
            <div className="mx-auto flex max-w-xl flex-col items-center rounded-[1.6rem] border border-dashed border-border bg-card/70 px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-gold-soft text-gold-foreground">
                <Quote className="size-5" />
              </span>
              <p className="mt-3 font-heading text-xl font-medium">The first reviews are being written</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Once events are completed and paid for, verified customer reviews will appear right here.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((review, index) => (
                <Reveal key={review.id} delay={(index % 3) * 0.07}>
                  <figure className="relative flex h-full flex-col rounded-[1.6rem] border border-border/80 bg-card p-6 shadow-[0_1px_0_rgba(24,45,35,0.03)]">
                    <Quote className="absolute top-5 right-5 size-8 text-gold/25" aria-hidden="true" />
                    <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, starIndex) => (
                        <Star
                          key={starIndex}
                          className={
                            starIndex < Math.round(review.rating)
                              ? "size-4 fill-gold text-gold"
                              : "size-4 text-border"
                          }
                        />
                      ))}
                    </div>
                    <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-foreground/85">
                      “{review.comment}”
                    </blockquote>
                    <figcaption className="mt-5 flex items-center gap-3 border-t border-border/80 pt-4">
                      <UserAvatar name={review.customer?.name ?? "CaterPro customer"} image={review.customer?.image} className="size-10" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {review.customer?.name ?? "CaterPro customer"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {review.packageName ? `${review.packageName} · ` : ""}
                          {formatDate(review.createdAt)}
                        </p>
                      </div>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
