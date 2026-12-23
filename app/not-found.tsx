import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Compass, Home, Search, UtensilsCrossed } from "lucide-react";

import { AssistantWidget } from "@/components/ai/assistant-widget";
import { Logo } from "@/components/logo";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you were looking for has moved or never existed. Explore CaterPro catering packages instead.",
};

const SUGGESTIONS = [
  {
    href: "/packages",
    label: "Browse catering packages",
    copy: "Search menus by occasion, category and budget.",
    icon: UtensilsCrossed,
  },
  {
    href: "/packages?categoryId=",
    label: "Explore by category",
    copy: "Weddings, corporate events, birthdays and more.",
    icon: Compass,
  },
  {
    href: "/contact",
    label: "Talk to the CaterPro team",
    copy: "Questions about booking or partnering? We're here.",
    icon: Search,
  },
];

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="container-x py-16 sm:py-24">
          <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
            {/* Editorial panel */}
            <div className="relative overflow-hidden rounded-[1.75rem] bg-sidebar px-7 py-12 text-sidebar-foreground sm:px-10 sm:py-14">
              <div className="paper-grain pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
              <div className="pointer-events-none absolute -top-20 -right-12 size-64 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-16 -left-16 size-56 rounded-full bg-terracotta/25 blur-3xl" aria-hidden="true" />

              <div className="relative">
                <Logo tone="light" href="/" />
                <p className="mt-10 text-[0.66rem] font-semibold tracking-[0.2em] text-gold uppercase">
                  <span className="mr-2 inline-block h-px w-6 align-middle bg-gold" aria-hidden="true" />
                  Lost in the kitchen
                </p>
                <p className="mt-4 font-heading text-[5.5rem] leading-[0.85] font-semibold tracking-tight text-sidebar-foreground sm:text-[7rem]">
                  4<span className="text-gold italic">0</span>4
                </p>
                <h1 className="mt-5 font-heading text-3xl leading-tight font-medium sm:text-[2.2rem]">
                  This dish isn&apos;t on <span className="text-gold italic">our menu.</span>
                </h1>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-sidebar-foreground/70">
                  The page you were looking for has been moved, renamed, or maybe never made it out of the kitchen. Let&apos;s
                  get you back to something delicious.
                </p>
                <div className="mt-7 flex flex-wrap gap-2.5">
                  <Button
                    render={<Link href="/" />}
                    className="h-11 rounded-full bg-gold px-5 text-sm font-semibold text-sidebar-primary-foreground hover:bg-gold/90"
                  >
                    <Home className="size-4" /> Back to home
                  </Button>
                  <Button
                    render={<Link href="/packages" />}
                    variant="outline"
                    className="h-11 rounded-full border-sidebar-border bg-sidebar-accent/40 px-5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  >
                    Explore packages <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Suggestions */}
            <div>
              <p className="eyebrow text-primary">
                <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> Popular destinations
              </p>
              <h2 className="mt-3 font-heading text-3xl leading-tight font-medium text-foreground">
                Perhaps you were looking for <span className="text-primary italic">one of these?</span>
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Try one of our most-loved pages, or ask the CaterPro Assistant in the corner to help you find the perfect
                menu.
              </p>

              <div className="mt-6 space-y-3">
                {SUGGESTIONS.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href === "/packages?categoryId=" ? "/packages" : item.href}
                    className="group flex items-center gap-4 rounded-2xl border border-border/80 bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_22px_45px_-34px_rgba(24,45,35,0.5)]"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                      <item.icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground group-hover:text-primary">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{item.copy}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                ))}
              </div>

              <p className="mt-6 text-xs text-muted-foreground">
                Need help?{" "}
                <Link href="/contact" className="font-semibold text-primary underline-offset-4 hover:underline">
                  Contact our team
                </Link>{" "}
                or return to the{" "}
                <Link href="/" className="font-semibold text-primary underline-offset-4 hover:underline">
                  homepage
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <AssistantWidget />
    </div>
  );
}
