import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  ChefHat,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react"

import { HowItWorks } from "@/components/home/how-it-works"
import { PageHero } from "@/components/site/page-hero"
import { Reveal } from "@/components/site/reveal"
import { SafeImage } from "@/components/site/safe-image"
import { SectionHeading } from "@/components/site/section-heading"
import { IMAGES } from "@/lib/site-data"

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how CaterPro connects hosts with verified catering businesses through transparent pricing, organized bookings and pay-after-service payments.",
}

const VALUES = [
  {
    icon: HeartHandshake,
    title: "Hospitality first",
    text: "Every feature is designed around how real events feel — calm hosts, confident kitchens and happy guests.",
  },
  {
    icon: ShieldCheck,
    title: "Trust through transparency",
    text: "Fixed per-person pricing, complete menu lists and clear statuses. What you see before booking is what you get.",
  },
  {
    icon: Leaf,
    title: "Local kitchens, elevated",
    text: "We help neighbourhood caterers and boutique catering houses present their craft with the polish it deserves.",
  },
]

const FAQS = [
  {
    question: "How does the “pay after service” model work?",
    answer:
      "You submit a booking request without paying anything. Once the catering manager accepts it, your booking is confirmed. After the event is delivered and the manager marks the booking as Completed, the full payment option unlocks in your dashboard.",
  },
  {
    question: "Is there any advance, partial payment or quotation negotiation?",
    answer:
      "No. CaterPro uses fixed package pricing only. Every package has a fixed price per person, and the total is calculated automatically as price per person × guest count. There is no bargaining, no advance and no partial payment.",
  },
  {
    question: "How is my total booking amount calculated?",
    answer:
      "The backend reads the package's fixed price per person from the database, multiplies it by the guest count you submitted, and stores the total. The frontend only displays an estimate — it can never change the final amount.",
  },
  {
    question: "Can I cancel a booking request?",
    answer:
      "Yes. While a request is still Pending, you can cancel it from your booking details page. Once a manager has confirmed an event, cancellation is handled directly with the catering manager.",
  },
  {
    question: "How do I become a catering partner?",
    answer:
      "Apply through our contact page. Our admin team reviews your business details and, once approved, creates and activates your Catering Manager account. Customers cannot self-assign manager or admin roles.",
  },
  {
    question: "Are online payments secure?",
    answer:
      "Payments are processed by a trusted payment gateway. CaterPro verifies every payment response on the server before marking a booking as Paid, and duplicate payments for the same booking are prevented.",
  },
  {
    question: "Can I customise the menu for my event?",
    answer:
      "You can add special instructions — dietary needs, serving time or menu preferences — when requesting a booking. The catering manager will review them and confirm what's possible before accepting.",
  },
]

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About CaterPro"
        crumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]}
        title={
          <>
            Food brings people together.{" "}
            <span className="text-primary italic">
              We make the table easier.
            </span>
          </>
        }
        description="CaterPro is an online catering service management platform that connects hosts with verified catering businesses — bringing discovery, booking coordination and secure post-service payment into one calm, organised place."
      />

      <section className="py-20 lg:py-24">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <Reveal>
            <span className="eyebrow">
              <span
                className="inline-block h-px w-6 bg-gold"
                aria-hidden="true"
              />{" "}
              Our story
            </span>
            <h2 className="mt-3 text-3xl leading-[1.12] font-medium text-foreground sm:text-4xl">
              Booking catering shouldn&apos;t feel like{" "}
              <span className="text-primary italic">a second job.</span>
            </h2>
            <div className="mt-5 space-y-4 text-base leading-relaxed text-muted-foreground">
              <p>
                Planning a wedding, a birthday, a corporate lunch or a family
                gathering already takes enough time. Chasing multiple caterers
                for menus, comparing prices over phone calls and agreeing on
                payments makes it harder than it should be.
              </p>
              <p>
                CaterPro was built to change that. Hosts explore curated
                packages with complete menus and fixed per-person prices. They
                submit event requests in one place, while catering businesses
                manage requests, preparations and payments from a dedicated
                dashboard.
              </p>
              <p>
                And because trust matters, customers pay the full amount only
                after the event has been served and marked completed. No
                advance, no haggling — just a great meal and a clear record of
                it.
              </p>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { icon: BadgeCheck, label: "Verified partners" },
                { icon: Sparkles, label: "Fixed pricing" },
                { icon: Timer, label: "Pay after service" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-2xl border border-border/80 bg-card px-4 py-3 text-sm font-medium text-foreground"
                >
                  <item.icon className="size-4 text-gold" /> {item.label}
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="relative">
            <div className="overflow-hidden rounded-[2rem] border-[7px] border-card bg-secondary shadow-[0_35px_70px_-40px_rgba(24,45,35,0.55)]">
              <div className="aspect-[4/3]">
                <SafeImage
                  src={IMAGES.whyChoose}
                  alt="Catering team preparing a curated event spread"
                />
              </div>
            </div>
            <div className="absolute -bottom-6 -left-2 w-56 rounded-2xl border border-border/80 bg-card p-5 shadow-[0_24px_50px_-30px_rgba(24,45,35,0.55)] sm:-left-6">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <ChefHat className="size-5" />
              </span>
              <p className="mt-3 font-heading text-2xl leading-none font-semibold text-foreground">
                3 roles.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Customers, Catering Managers and Admins — each with their own
                focused dashboard.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <HowItWorks />

      <section className="py-20 lg:py-24">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="What we believe"
              title={
                <>
                  A platform built on{" "}
                  <span className="text-primary italic">hospitality.</span>
                </>
              }
              description="The best events are the ones where hosts get to be guests too. Everything we build serves that idea."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {VALUES.map((value, index) => (
              <Reveal key={value.title} delay={index * 0.08}>
                <div className="flex h-full flex-col rounded-[1.6rem] border border-border/80 bg-card p-7 transition hover:-translate-y-1 hover:border-primary/25 hover:shadow-[0_24px_48px_-32px_rgba(24,45,35,0.5)]">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground">
                    <value.icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-heading text-2xl font-medium text-foreground">
                    {value.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {value.text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section
        id="partners"
        className="scroll-mt-24 border-y border-border/70 bg-secondary/40 py-20 lg:py-24"
      >
        <div className="container-x grid items-center gap-10 lg:grid-cols-[1fr_0.9fr]">
          <Reveal>
            <SectionHeading
              eyebrow="For catering businesses"
              title={
                <>
                  A calmer kitchen starts with{" "}
                  <span className="text-primary italic">
                    organised bookings.
                  </span>
                </>
              }
              description="CaterPro gives catering managers one dashboard for packages, menus, incoming requests, event progress and payments — without the chaos of scattered messages."
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/contact?topic=partner"
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] transition hover:-translate-y-0.5 hover:bg-primary/95"
              >
                Apply as a catering partner
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/packages"
                className="inline-flex h-12 items-center rounded-full border border-primary/20 bg-card px-6 text-sm font-semibold text-primary transition hover:border-primary/40"
              >
                See live packages
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-[1.8rem] border border-border/80 bg-card p-6 sm:p-7">
              <p className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                Manager account approval
              </p>
              <ol className="mt-4 space-y-4">
                {[
                  {
                    title: "Apply",
                    text: "Send us your business name, contact details and a short description of your services.",
                  },
                  {
                    title: "Verification",
                    text: "Our admin team reviews your application and confirms your kitchen details.",
                  },
                  {
                    title: "Account issued",
                    text: "An approved Catering Manager account is created for you by the admin.",
                  },
                  {
                    title: "Go live",
                    text: "Publish your packages and full menus, then start accepting booking requests.",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                        {step.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 py-20 lg:py-24">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <Reveal>
            <SectionHeading
              eyebrow="Frequently asked"
              title={
                <>
                  Questions,{" "}
                  <span className="text-primary italic">answered.</span>
                </>
              }
              description="Everything you might want to know before requesting a catering package on CaterPro."
            />
            <div className="mt-6 rounded-2xl border border-border/80 bg-card p-5 text-sm text-muted-foreground">
              Still unsure about something?{" "}
              <Link
                href="/contact"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Talk to our team
              </Link>{" "}
              or ask the CaterPro Assistant in the corner of your screen.
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="space-y-3">
              {FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-[1.3rem] border border-border/80 bg-card px-5 py-4 transition open:border-primary/25 open:shadow-[0_20px_40px_-32px_rgba(24,45,35,0.5)]"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[0.95rem] font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-primary transition group-open:rotate-45">
                      <svg
                        viewBox="0 0 24 24"
                        className="size-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
