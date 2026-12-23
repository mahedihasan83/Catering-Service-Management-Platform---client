"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
];

const CUSTOMER_LINKS = [
  { href: "/dashboard/customer", label: "Customer Dashboard" },
  { href: "/dashboard/customer/packages", label: "Explore Packages" },
  { href: "/packages", label: "All Catering Packages" },
  { href: "/register", label: "Create an Account" },
];

const PARTNER_LINKS = [
  { href: "/contact?topic=partner", label: "Become a Catering Partner" },
  { href: "/login", label: "Catering Manager Login" },
  { href: "/about#how-it-works", label: "How CaterPro Works" },
  { href: "/about#faq", label: "Frequently Asked Questions" },
];

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 21v-7.5h2.52l.38-2.93H13.5V8.7c0-.85.24-1.43 1.45-1.43h1.55V4.65c-.27-.04-1.19-.12-2.26-.12-2.24 0-3.77 1.37-3.77 3.88v2.16H7.94v2.93h2.53V21h3.03Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true" className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M6.94 8.5H4.06V20h2.88V8.5ZM5.5 4a1.67 1.67 0 1 0 0 3.34A1.67 1.67 0 0 0 5.5 4ZM20 13.4c0-3.13-1.67-4.9-3.9-4.9-1.34 0-2.25.68-2.8 1.5V8.5H10.4V20h2.9v-6.1c0-1.6.6-2.55 1.98-2.55 1.3 0 1.82.92 1.82 2.55V20H20v-6.6Z" />
    </svg>
  );
}

export function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

export function Footer() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address");
      return;
    }
    toast.success("You're on the list!", {
      description: "Seasonal menus and new catering partners, straight to your inbox.",
    });
    setEmail("");
  };

  return (
    <footer className="relative mt-24 overflow-hidden bg-sidebar text-sidebar-foreground">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="container-x relative py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.25fr_2fr]">
          <div className="max-w-sm">
            <Logo tone="light" href="/" />
            <p className="mt-5 text-sm leading-relaxed text-sidebar-foreground/70">
              CaterPro brings hosts and verified catering businesses onto one table — curated menus, transparent
              pricing, and payment only after your event is served.
            </p>

            <div className="mt-7 space-y-2.5 text-sm text-sidebar-foreground/80">
              <a href="mailto:hello@caterpro.com" className="flex items-center gap-2.5 transition hover:text-gold">
                <Mail className="size-4 text-gold" /> hello@caterpro.com
              </a>
              <a href="tel:+8801700000000" className="flex items-center gap-2.5 transition hover:text-gold">
                <Phone className="size-4 text-gold" /> +880 1700-000000
              </a>
              <p className="flex items-center gap-2.5">
                <MapPin className="size-4 text-gold" /> Dhaka, Bangladesh
              </p>
            </div>

            <div className="mt-7 flex items-center gap-2.5">
              {[
                { label: "Follow CaterPro on X", href: "https://x.com", icon: <XLogo className="size-3.5" /> },
                {
                  label: "CaterPro on Facebook",
                  href: "https://facebook.com",
                  icon: <FacebookIcon className="size-4" />,
                },
                {
                  label: "CaterPro on Instagram",
                  href: "https://instagram.com",
                  icon: <InstagramIcon className="size-4" />,
                },
                {
                  label: "CaterPro on LinkedIn",
                  href: "https://linkedin.com",
                  icon: <LinkedinIcon className="size-4" />,
                },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={social.label}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-sidebar-border bg-sidebar-accent/50 text-sidebar-foreground/80 transition hover:border-gold/60 hover:bg-gold hover:text-sidebar-primary-foreground"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            <div>
              <h3 className="font-sans text-xs font-semibold tracking-[0.16em] text-gold uppercase">Quick Links</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {QUICK_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sidebar-foreground/75 transition hover:text-sidebar-foreground hover:underline hover:underline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-sans text-xs font-semibold tracking-[0.16em] text-gold uppercase">For Customers</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {CUSTOMER_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sidebar-foreground/75 transition hover:text-sidebar-foreground hover:underline hover:underline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-sans text-xs font-semibold tracking-[0.16em] text-gold uppercase">For Partners</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {PARTNER_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex items-center gap-1 text-sidebar-foreground/75 transition hover:text-sidebar-foreground hover:underline hover:underline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Newsletter */}
        <div className="mt-14 grid gap-6 rounded-3xl border border-sidebar-border bg-sidebar-accent/35 p-6 sm:p-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow text-gold">The CaterPro Letter</p>
            <h3 className="mt-2 text-2xl font-medium text-sidebar-foreground">
              Fresh menus &amp; planning tips, once a month.
            </h3>
            <p className="mt-1.5 text-sm text-sidebar-foreground/65">
              No spam — just seasonal menus, new partners and event inspiration.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex flex-col gap-2.5 sm:flex-row" noValidate>
            <label htmlFor="footer-newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-newsletter-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="h-11 flex-1 rounded-full border border-sidebar-border bg-sidebar/60 px-5 text-sm text-sidebar-foreground outline-none placeholder:text-sidebar-foreground/45 focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-gold/20"
            />
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-sidebar-primary-foreground transition hover:bg-gold/90 active:translate-y-px"
            >
              Subscribe <Send className="size-4" />
            </button>
          </form>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-sidebar-border pt-7 text-xs text-sidebar-foreground/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CaterPro. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/about" className="transition hover:text-sidebar-foreground">
              About CaterPro
            </Link>
            <Link href="/contact" className="transition hover:text-sidebar-foreground">
              Support
            </Link>
            <Link href="/unauthorized" className="transition hover:text-sidebar-foreground">
              Access policy
            </Link>
            <span className="inline-flex items-center gap-1 text-gold">
              Pay after service <ArrowUpRight className="size-3.5" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
