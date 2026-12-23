import Link from "next/link";
import { ArrowRight, ChefHat, CheckCircle2 } from "lucide-react";

import { Reveal } from "@/components/site/reveal";

export function PartnerCta() {
  return (
    <section className="py-20 lg:py-24">
      <div className="container-x">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.25rem] bg-sidebar px-6 py-12 text-sidebar-foreground sm:px-10 lg:px-16 lg:py-16">
            <div className="paper-grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
            <div
              className="pointer-events-none absolute -top-32 -right-20 size-96 rounded-full bg-gold/20 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-sidebar-primary/10 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-accent/60 px-3.5 py-1.5 text-[0.7rem] font-semibold tracking-[0.14em] text-gold uppercase">
                  <ChefHat className="size-3.5" /> For catering businesses
                </span>
                <h2 className="mt-5 max-w-2xl text-3xl leading-[1.1] font-medium text-balance sm:text-4xl lg:text-[2.9rem]">
                  Your kitchen has a signature.{" "}
                  <span className="text-gold italic">Let hosts discover it.</span>
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-sidebar-foreground/70 sm:text-base">
                  Join CaterPro as a verified catering partner. Publish your packages and menus, receive
                  organised booking requests, update event progress and get paid after every successful service.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/contact?topic=partner"
                    className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-sidebar-primary-foreground transition hover:-translate-y-0.5 hover:bg-gold/90"
                  >
                    Become a Catering Partner
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-12 items-center justify-center rounded-full border border-sidebar-border bg-sidebar-accent/40 px-6 text-sm font-semibold text-sidebar-foreground transition hover:bg-sidebar-accent"
                  >
                    Manager login
                  </Link>
                </div>
              </div>

              <div className="rounded-[1.6rem] border border-sidebar-border bg-sidebar-accent/45 p-6 backdrop-blur">
                <p className="text-[0.68rem] font-semibold tracking-[0.16em] text-gold uppercase">
                  How partner approval works
                </p>
                <ul className="mt-4 space-y-3.5 text-sm">
                  {[
                    "Apply through our team with your business details.",
                    "Our admin verifies your kitchen and activates your manager account.",
                    "Publish packages with menus, photos and fixed per-person pricing.",
                    "Accept requests, mark events completed and track every payment.",
                  ].map((line) => (
                    <li key={line} className="flex gap-2.5 text-sidebar-foreground/80">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
