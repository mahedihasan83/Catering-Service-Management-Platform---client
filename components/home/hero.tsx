"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarCheck, ShieldCheck, Sparkles, Star } from "lucide-react";

import { SafeImage } from "@/components/site/safe-image";
import { IMAGES } from "@/lib/site-data";

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const, delay },
  }),
};

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="paper-grain absolute inset-0 opacity-60" />
        <div className="absolute -top-24 -right-24 size-[28rem] rounded-full bg-gold-soft/70 blur-3xl" />
        <div className="absolute top-1/2 -left-40 size-[26rem] rounded-full bg-secondary/80 blur-3xl" />
      </div>

      <div className="container-x relative grid items-center gap-14 pt-12 pb-16 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16 lg:pt-20 lg:pb-24">
        {/* Copy */}
        <div>
          <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0}>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold tracking-[0.14em] text-primary uppercase shadow-[0_6px_18px_-12px_rgba(31,77,58,0.6)]">
              <Sparkles className="size-3.5 text-gold" />
              Catering, simplified
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={0.08}
            className="mt-6 font-heading text-[2.75rem] leading-[1.04] font-medium tracking-[-0.03em] text-foreground sm:text-6xl lg:text-[4.4rem]"
          >
            Catering,
            <br />
            <span className="relative inline-block text-primary italic">
              thoughtfully
              <svg
                className="absolute -bottom-2 left-0 h-3 w-full text-gold"
                viewBox="0 0 220 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M3 8.5C45 2.5 105 1.5 217 6.5"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>{" "}
            served.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={0.16}
            className="mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            CaterPro connects you with verified catering businesses across Bangladesh. Explore curated
            packages, request a booking for your event, and pay only after the last plate is served.
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={0.24}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href="/packages"
              className="group inline-flex h-13 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-[0_18px_36px_-18px_rgba(31,77,58,0.85)] transition hover:-translate-y-0.5 hover:bg-primary/95"
            >
              Explore Catering Services
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/contact?topic=partner"
              className="group inline-flex h-13 items-center justify-center gap-2 rounded-full border border-primary/20 bg-card/70 px-7 text-sm font-semibold text-primary transition hover:border-primary/40 hover:bg-card"
            >
              Become a Catering Partner
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={0.32}
            className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4 border-t border-border/80 pt-7"
          >
            {[
              { icon: BadgeCheck, label: "Verified catering partners" },
              { icon: CalendarCheck, label: "Pay after service completion" },
              { icon: ShieldCheck, label: "Secure, fixed-price bookings" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-sm text-foreground/75">
                <item.icon className="size-4 text-primary" />
                {item.label}
              </div>
            ))}
          </motion.div>
        </div>

        {/* Visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          className="relative mx-auto w-full max-w-[34rem] lg:max-w-none"
        >
          <div className="relative">
            {/* Arch frame */}
            <div className="arch-image relative ml-auto aspect-[4/5] w-[88%] overflow-hidden border-[7px] border-card bg-secondary shadow-[0_40px_80px_-40px_rgba(24,45,35,0.55)]">
              <SafeImage
                src={IMAGES.heroMain}
                alt="A professionally catered event spread with elegant dishes"
                imgClassName="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12281e]/45 via-transparent to-transparent" />
            </div>

            {/* Secondary small image */}
            <div className="absolute -bottom-5 -left-1 hidden w-[42%] overflow-hidden rounded-[1.6rem] border-[6px] border-card bg-secondary shadow-[0_30px_60px_-30px_rgba(24,45,35,0.55)] sm:block">
              <div className="aspect-[4/3]">
                <SafeImage
                  src={IMAGES.heroSecondary}
                  alt="A beautifully set table at a wedding reception"
                />
              </div>
            </div>

            {/* Floating: confirmed booking */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.65, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-10 -left-2 flex items-center gap-3 rounded-2xl border border-border/70 bg-card/95 px-4 py-3 shadow-[0_22px_45px_-25px_rgba(24,45,35,0.55)] backdrop-blur sm:top-16 sm:-left-4"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <CalendarCheck className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-foreground">Booking confirmed</p>
                <p className="text-[0.7rem] text-muted-foreground">Wedding · 220 guests</p>
              </div>
            </motion.div>

            {/* Floating: pay after service */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 bottom-8 w-[13.5rem] rounded-2xl border border-border/70 bg-card/95 p-4 shadow-[0_22px_45px_-25px_rgba(24,45,35,0.55)] backdrop-blur sm:right-[-0.75rem]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[0.65rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Pay after service
                </span>
                <span className="flex size-7 items-center justify-center rounded-full bg-gold/20 text-gold">
                  <BadgeCheck className="size-4" />
                </span>
              </div>
              <p className="mt-2 font-heading text-2xl font-semibold text-foreground">৳85,000</p>
              <p className="mt-0.5 text-[0.7rem] text-muted-foreground">Full payment, one transaction</p>
              <div className="mt-3 flex items-center gap-1 text-[0.7rem] font-medium text-primary">
                <Star className="size-3.5 fill-gold text-gold" /> Event completed · Paid
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
