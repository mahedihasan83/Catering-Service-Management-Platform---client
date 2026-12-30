"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Heart,
  IndianRupee,
  Plus,
  Wallet,
} from "lucide-react";

import { StatusDonutChart, TrendAreaChart } from "@/components/dashboard/charts";
import { StatCard } from "@/components/dashboard/stat-card";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/status-badges";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/dashboard/states";
import { SafeImage } from "@/components/site/safe-image";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatCurrency, formatDate } from "@/lib/format";

export function CustomerOverviewClient() {
  const { data: session } = useSession();
  const { data, loading, error, reload } = useAsyncData(() => api.customer.overview(), []);
  const firstName = session?.user?.name?.split(" ")[0];

  if (error && !data) {
    return <ErrorState title="We couldn't load your dashboard" message={error} onRetry={reload} />;
  }

  const stats = data?.stats;
  const monthlySpend = data?.monthlySpend ?? [];
  const statusBreakdown = data?.statusBreakdown ?? [];
  const recentBookings = data?.recentBookings ?? [];

  return (
    <div className="space-y-6">
      {/* Greeting banner */}
      <section className="relative overflow-hidden rounded-[1.6rem] bg-sidebar px-6 py-7 text-sidebar-foreground sm:px-8">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-gold/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow text-gold">
              <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> Customer dashboard
            </p>
            <h2 className="mt-2 font-heading text-3xl leading-tight font-medium sm:text-[2.1rem]">
              {firstName ? `Welcome back, ${firstName}.` : "Welcome back."}{" "}
              <span className="text-gold italic">What are we celebrating?</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-sidebar-foreground/70">
              Track your event requests, follow preparation progress and pay securely only after your event is served.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              render={<Link href="/dashboard/customer/packages" />}
              className="h-11 rounded-full bg-gold px-5 text-sm font-semibold text-sidebar-primary-foreground hover:bg-gold/90"
            >
              <Compass className="size-4" /> Explore packages
            </Button>
            <Button
              render={<Link href="/dashboard/customer/bookings" />}
              variant="outline"
              className="h-11 rounded-full border-sidebar-border bg-sidebar-accent/40 px-5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <CalendarCheck className="size-4" /> My bookings
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Booking statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {loading && !data ? (
          Array.from({ length: 5 }).map((_, index) => <CardSkeleton key={index} className="h-[8.25rem]" />)
        ) : (
          <>
            <StatCard
              label="Total bookings"
              value={stats?.totalBookings ?? 0}
              icon={CalendarCheck}
              tone="pine"
              hint="All requests you've submitted"
            />
            <StatCard
              label="Pending requests"
              value={stats?.pendingRequests ?? 0}
              icon={Clock}
              tone="gold"
              hint="Awaiting manager review"
            />
            <StatCard
              label="Confirmed"
              value={stats?.confirmedBookings ?? 0}
              icon={CheckCircle2}
              tone="cream"
              hint="Accepted & upcoming events"
            />
            <StatCard
              label="Completed events"
              value={stats?.completedEvents ?? 0}
              icon={CalendarCheck}
              tone="terracotta"
              hint="Served and ready to pay"
            />
            <StatCard
              label="Total paid"
              value={formatCurrency(stats?.totalPaid ?? 0)}
              icon={IndianRupee}
              tone="pine"
              hint="Successful payments to date"
            />
          </>
        )}
      </section>

      {/* Charts */}
      <section className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Monthly spending
              </p>
              <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Payments over time</h3>
            </div>
            <span className="flex size-10 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Wallet className="size-4" />
            </span>
          </div>
          {loading && !data ? (
            <div className="mt-5 h-64 animate-pulse rounded-2xl bg-muted/70" />
          ) : (
            <TrendAreaChart
              className="mt-4"
              data={monthlySpend}
              dataKey="amount"
              label="Spent"
              emptyText="Once you make a payment after an event, your spending trend will appear here."
            />
          )}
        </div>

        <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Booking status mix
          </p>
          <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Where things stand</h3>
          {loading && !data ? (
            <div className="mt-5 h-56 animate-pulse rounded-2xl bg-muted/70" />
          ) : (
            <div className="mt-4">
              <StatusDonutChart data={statusBreakdown} emptyText="Submit your first booking request to see your status breakdown." />
            </div>
          )}
        </div>
      </section>

      {/* Recent bookings */}
      <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Latest activity
            </p>
            <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Recent booking requests</h3>
          </div>
          <Link
            href="/dashboard/customer/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            View all bookings <ArrowUpRight className="size-4" />
          </Link>
        </div>

        <div className="mt-5">
          {loading && !data ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-20 animate-pulse rounded-2xl bg-muted/70" />
              ))}
            </div>
          ) : recentBookings.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No booking requests yet"
              description="Explore verified catering packages and send your first event request. You won't pay anything until the event is served."
              action={
                <Button render={<Link href="/dashboard/customer/packages" />} className="h-10 rounded-full px-5">
                  <Plus className="size-4" /> Explore packages
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {recentBookings.slice(0, 5).map((booking) => (
                <li key={booking.id}>
                  <Link
                    href={`/dashboard/customer/bookings/${booking.id}`}
                    className="group flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/50 p-3.5 transition hover:border-primary/30 hover:bg-card sm:flex-row sm:items-center"
                  >
                    <div className="h-16 w-full shrink-0 overflow-hidden rounded-xl bg-secondary sm:w-24">
                      <SafeImage src={booking.package?.image} alt={booking.package?.name ?? "Catering package"} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold text-foreground group-hover:text-primary">
                          {booking.package?.name ?? "Catering package"}
                        </p>
                        <BookingStatusBadge status={booking.status} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDate(booking.eventDate)} · {booking.guestCount} guests · {booking.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                      <p className="font-heading text-lg leading-none font-semibold text-foreground">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                      <PaymentStatusBadge status={booking.paymentStatus} />
                    </div>
                    <ArrowUpRight className="hidden size-4 shrink-0 text-muted-foreground transition group-hover:text-primary sm:block" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Quick links */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            href: "/dashboard/customer/packages",
            icon: Compass,
            title: "Explore packages",
            text: "Browse verified menus and save favourites.",
          },
          {
            href: "/dashboard/customer/payments",
            icon: IndianRupee,
            title: "Payment history",
            text: "Every transaction and receipt in one place.",
          },
          {
            href: "/dashboard/customer/wishlist",
            icon: Heart,
            title: "Your wishlist",
            text: "Shortlisted packages ready when you are.",
          },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="group flex items-start gap-4 rounded-[1.4rem] border border-border/80 bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_20px_40px_-30px_rgba(24,45,35,0.5)]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
              <link.icon className="size-4" />
            </span>
            <div>
              <p className="font-semibold text-foreground group-hover:text-primary">{link.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{link.text}</p>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
