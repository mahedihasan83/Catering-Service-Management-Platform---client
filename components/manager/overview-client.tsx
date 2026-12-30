"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  Package,
  Plus,
  ReceiptText,
  TrendingUp,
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
import { cn } from "@/lib/utils";

export function ManagerOverviewClient() {
  const { data: session } = useSession();
  const { data, loading, error, reload } = useAsyncData(() => api.manager.overview(), []);
  const businessName =
    (session?.user as { businessName?: string | null } | undefined)?.businessName || session?.user?.name?.split(" ")[0];

  if (error && !data) {
    return <ErrorState title="We couldn't load your dashboard" message={error} onRetry={reload} />;
  }

  const stats = data?.stats;
  const monthlyRevenue = data?.monthlyRevenue ?? [];
  const statusBreakdown = data?.statusBreakdown ?? [];
  const recentBookings = data?.recentBookings ?? [];
  const awaitingPayment = data?.awaitingPayment ?? [];
  const topPackages = data?.topPackages ?? [];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <section className="relative overflow-hidden rounded-[1.6rem] bg-sidebar px-6 py-7 text-sidebar-foreground sm:px-8">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow text-gold">
              <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> Catering manager workspace
            </p>
            <h2 className="mt-2 font-heading text-3xl leading-tight font-medium sm:text-[2.1rem]">
              {businessName ? `${businessName}, ` : ""}
              <span className="text-gold italic">here&apos;s your kitchen today.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-sidebar-foreground/70">
              Review incoming requests, move confirmed events through preparation and track every payment after service.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              render={<Link href="/dashboard/manager/packages/new" />}
              className="h-11 rounded-full bg-gold px-5 text-sm font-semibold text-sidebar-primary-foreground hover:bg-gold/90"
            >
              <Plus className="size-4" /> Add a package
            </Button>
            <Button
              render={<Link href="/dashboard/manager/bookings" />}
              variant="outline"
              className="h-11 rounded-full border-sidebar-border bg-sidebar-accent/40 px-5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <ClipboardList className="size-4" /> Booking requests
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Business statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !data ? (
          Array.from({ length: 8 }).map((_, index) => <CardSkeleton key={index} className="h-[8.25rem]" />)
        ) : (
          <>
            <StatCard
              label="Total revenue"
              value={formatCurrency(stats?.totalRevenue ?? 0)}
              hint={`${stats?.successfulTransactions ?? 0} successful transactions`}
              icon={IndianRupee}
              tone="pine"
            />
            <StatCard
              label="Awaiting payment"
              value={formatCurrency(stats?.awaitingPaymentAmount ?? 0)}
              hint={`${stats?.awaitingPaymentCount ?? 0} completed events to be paid`}
              icon={Clock}
              tone="gold"
            />
            <StatCard
              label="Total bookings"
              value={stats?.totalRequests ?? 0}
              hint="All requests received from customers"
              icon={CalendarCheck}
              tone="cream"
            />
            <StatCard
              label="Confirmed bookings"
              value={stats?.confirmedBookings ?? 0}
              hint="Accepted and in your pipeline"
              icon={CheckCircle2}
              tone="terracotta"
            />
            <StatCard
              label="Completed events"
              value={stats?.completedEvents ?? 0}
              hint="Served events, ready for payment"
              icon={CheckCircle2}
              tone="cream"
            />
            <StatCard
              label="Published packages"
              value={stats?.totalPackages ?? 0}
              hint="Menus customers can book"
              icon={Package}
              tone="gold"
            />
            <StatCard
              label="Successful payments"
              value={stats?.successfulTransactions ?? 0}
              hint="Verified transactions"
              icon={ReceiptText}
              tone="pine"
            />
            <StatCard
              label="Pending clearance"
              value={stats?.awaitingPaymentCount ?? 0}
              hint="Completed events without payment"
              icon={Wallet}
              tone="terracotta"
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
                Revenue overview
              </p>
              <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Monthly revenue</h3>
            </div>
            <span className="flex size-10 items-center justify-center rounded-2xl bg-secondary text-primary">
              <TrendingUp className="size-4" />
            </span>
          </div>
          {loading && !data ? (
            <div className="mt-5 h-64 animate-pulse rounded-2xl bg-muted/70" />
          ) : (
            <TrendAreaChart
              className="mt-4"
              data={monthlyRevenue}
              dataKey="revenue"
              label="Revenue"
              emptyText="Revenue from verified payments will chart here as customers pay for completed events."
            />
          )}
        </div>
        <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Booking pipeline
          </p>
          <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Status breakdown</h3>
          {loading && !data ? (
            <div className="mt-5 h-56 animate-pulse rounded-2xl bg-muted/70" />
          ) : (
            <div className="mt-4">
              <StatusDonutChart
                data={statusBreakdown}
                emptyText="Booking statuses will appear once customers start requesting your packages."
              />
            </div>
          )}
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        {/* Recent bookings */}
        <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Latest requests
              </p>
              <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Recent booking activity</h3>
            </div>
            <Link
              href="/dashboard/manager/bookings"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              View all <ArrowUpRight className="size-4" />
            </Link>
          </div>

          <div className="mt-5">
            {loading && !data ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-18 animate-pulse rounded-2xl bg-muted/70" />
                ))}
              </div>
            ) : recentBookings.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No booking requests yet"
                description="Publish packages with complete menus and photos so customers can start requesting your services."
                action={
                  <Button render={<Link href="/dashboard/manager/packages/new" />} className="h-10 rounded-full px-5">
                    <Plus className="size-4" /> Create a package
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {recentBookings.slice(0, 5).map((booking) => (
                  <li key={booking.id}>
                    <Link
                      href={`/dashboard/manager/bookings/${booking.id}`}
                      className="group flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/40 p-3.5 transition hover:border-primary/30 hover:bg-card sm:flex-row sm:items-center"
                    >
                      <div className="h-14 w-full shrink-0 overflow-hidden rounded-xl bg-secondary sm:w-20">
                        <SafeImage src={booking.package?.image} alt={booking.package?.name ?? "Package"} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-semibold text-foreground group-hover:text-primary">
                            {booking.package?.name ?? "Catering package"}
                          </p>
                          <BookingStatusBadge status={booking.status} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {booking.customer?.name ?? "Customer"} · {formatDate(booking.eventDate)} · {booking.guestCount}{" "}
                          guests
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
                        <p className="font-heading text-lg leading-none font-semibold text-foreground">
                          {formatCurrency(booking.totalAmount)}
                        </p>
                        <PaymentStatusBadge status={booking.paymentStatus} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <div className="space-y-5">
          {/* Awaiting payment */}
          <section className="rounded-[1.5rem] border border-gold/35 bg-gradient-to-br from-gold-soft/50 to-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-gold-foreground uppercase">
                  Awaiting customer payment
                </p>
                <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Completed, not yet paid</h3>
              </div>
              <span className="flex size-10 items-center justify-center rounded-2xl bg-gold text-sidebar-primary-foreground">
                <Clock className="size-4" />
              </span>
            </div>

            <div className="mt-4">
              {loading && !data ? (
                <div className="h-28 animate-pulse rounded-2xl bg-muted/70" />
              ) : awaitingPayment.length === 0 ? (
                <p className="rounded-2xl bg-card/70 px-4 py-6 text-center text-sm text-muted-foreground">
                  Nothing pending. Completed events will appear here until the customer pays the full amount.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {awaitingPayment.slice(0, 5).map((booking) => (
                    <li key={booking.id}>
                      <Link
                        href={`/dashboard/manager/bookings/${booking.id}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/85 px-3.5 py-3 transition hover:border-primary/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {booking.package?.name ?? "Catering package"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {booking.customer?.name ?? "Customer"} · {formatDate(booking.eventDate)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-heading text-base leading-none font-semibold text-foreground">
                            {formatCurrency(booking.totalAmount)}
                          </p>
                          <span className="mt-1 inline-block text-[0.66rem] font-semibold text-primary">
                            {booking.paymentStatus === "failed" ? "Payment failed" : "Awaiting payment"}
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="mt-3 text-[0.7rem] leading-relaxed text-gold-foreground/80">
              Managers can never mark a booking as paid — the payment gateway and server verification handle it.
            </p>
          </section>

          {/* Top packages */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Performance
            </p>
            <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Top packages</h3>
            <div className="mt-4">
              {loading && !data ? (
                <div className="h-28 animate-pulse rounded-2xl bg-muted/70" />
              ) : topPackages.length === 0 ? (
                <p className="rounded-2xl bg-secondary/40 px-4 py-6 text-center text-sm text-muted-foreground">
                  Your best-performing menus will be ranked here once bookings arrive.
                </p>
              ) : (
                <ol className="space-y-3">
                  {topPackages.slice(0, 5).map((item, index) => (
                    <li key={item.name} className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                          index === 0 ? "bg-gold text-sidebar-primary-foreground" : "bg-secondary text-primary",
                        )}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                        <p className="text-[0.7rem] text-muted-foreground">{item.bookings} bookings</p>
                      </div>
                      <p className="text-sm font-semibold text-foreground">{formatCurrency(item.revenue)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
