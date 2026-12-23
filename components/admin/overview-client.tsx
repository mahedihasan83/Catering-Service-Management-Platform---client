"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  IndianRupee,
  Package,
  ReceiptText,
  TrendingUp,
  Users,
} from "lucide-react";

import { StatusDonutChart, TrendAreaChart } from "@/components/dashboard/charts";
import { StatCard } from "@/components/dashboard/stat-card";
import { TransactionStatusBadge } from "@/components/dashboard/status-badges";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/dashboard/states";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, formatDateTime, humanize } from "@/lib/format";
import { cn } from "@/lib/utils";

const QUICK_LINKS = [
  { href: "/dashboard/admin/managers", label: "Managers", icon: Building2, copy: "Add, approve or deactivate partners" },
  { href: "/dashboard/admin/customers", label: "Customers", icon: Users, copy: "Search people and manage roles" },
  { href: "/dashboard/admin/packages", label: "Packages", icon: Package, copy: "Audit menus, visibility and pricing" },
  { href: "/dashboard/admin/bookings", label: "Bookings", icon: CalendarCheck, copy: "Monitor every request and flag issues" },
];

export function AdminOverviewClient() {
  const { data, loading, error, reload } = useAsyncData(() => api.admin.overview(), []);

  if (error && !data) {
    return <ErrorState title="We couldn't load the admin overview" message={error} onRetry={reload} />;
  }

  const stats = data?.stats;
  const monthlyRevenue = data?.monthlyRevenue ?? [];
  const statusBreakdown = data?.statusBreakdown ?? [];
  const topPackages = data?.topPackages ?? [];
  const recentTransactions = data?.recentTransactions ?? [];

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-[1.6rem] bg-sidebar px-6 py-7 text-sidebar-foreground sm:px-8">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow text-gold">
              <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> Platform command centre
            </p>
            <h2 className="mt-2 font-heading text-3xl leading-tight font-medium sm:text-[2.1rem]">
              The whole marketplace, <span className="text-gold italic">at a glance.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-sidebar-foreground/70">
              Oversee partners, customers, menus and money. Every figure below is derived from verified bookings and
              gateway-confirmed payments.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              render={<Link href="/dashboard/admin/managers" />}
              className="h-11 rounded-full bg-gold px-5 text-sm font-semibold text-sidebar-primary-foreground hover:bg-gold/90"
            >
              <Building2 className="size-4" /> Manage partners
            </Button>
            <Button
              render={<Link href="/dashboard/admin/transactions" />}
              variant="outline"
              className="h-11 rounded-full border-sidebar-border bg-sidebar-accent/40 px-5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <ReceiptText className="size-4" /> Transactions
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Platform statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading && !data ? (
          Array.from({ length: 6 }).map((_, index) => <CardSkeleton key={index} className="h-[8.25rem]" />)
        ) : (
          <>
            <StatCard
              label="Customers"
              value={stats?.totalCustomers ?? 0}
              hint="Registered accounts on the platform"
              icon={Users}
              tone="pine"
            />
            <StatCard
              label="Catering managers"
              value={stats?.totalManagers ?? 0}
              hint="Partners authorised by admins"
              icon={Building2}
              tone="gold"
            />
            <StatCard
              label="Published packages"
              value={stats?.totalPackages ?? 0}
              hint="Menus listed across all partners"
              icon={Package}
              tone="cream"
            />
            <StatCard
              label="Total bookings"
              value={stats?.totalBookings ?? 0}
              hint="All requests across the marketplace"
              icon={CalendarCheck}
              tone="terracotta"
            />
            <StatCard
              label="Completed events"
              value={stats?.completedEvents ?? 0}
              hint="Served events where payment is unlocked"
              icon={CheckCircle2}
              tone="cream"
            />
            <StatCard
              label="Platform revenue"
              value={formatCurrency(stats?.totalRevenue ?? 0)}
              hint="Verified payments collected from customers"
              icon={IndianRupee}
              tone="pine"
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
              <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Monthly platform revenue</h3>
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
              emptyText="Verified customer payments will chart here as completed events are paid."
            />
          )}
        </div>
        <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Marketplace activity
          </p>
          <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Bookings by status</h3>
          {loading && !data ? (
            <div className="mt-5 h-56 animate-pulse rounded-2xl bg-muted/70" />
          ) : (
            <div className="mt-4">
              <StatusDonutChart
                data={statusBreakdown}
                emptyText="Booking status distribution will appear once requests start arriving."
              />
            </div>
          )}
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        {/* Top packages */}
        <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Marketplace performance
              </p>
              <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Top performing packages</h3>
            </div>
            <Link
              href="/dashboard/admin/packages"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              All packages <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="mt-5">
            {loading && !data ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-14 animate-pulse rounded-2xl bg-muted/70" />
                ))}
              </div>
            ) : topPackages.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No package performance yet"
                description="Once bookings and payments flow through the marketplace, the strongest menus will be ranked here."
              />
            ) : (
              <ol className="space-y-3">
                {topPackages.slice(0, 6).map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex items-center gap-3.5 rounded-2xl bg-secondary/30 px-4 py-3">
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        index === 0 ? "bg-gold text-sidebar-primary-foreground" : "bg-card text-primary",
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                      <p className="text-[0.7rem] text-muted-foreground">
                        {item.bookings} {item.bookings === 1 ? "booking" : "bookings"}
                      </p>
                    </div>
                    <p className="shrink-0 font-heading text-lg leading-none font-semibold text-foreground">
                      {formatCurrency(item.revenue)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        {/* Recent transactions + quick links */}
        <div className="space-y-5">
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Money movement
                </p>
                <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Recent transactions</h3>
              </div>
              <Link
                href="/dashboard/admin/transactions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                View all <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <div className="mt-4">
              {loading && !data ? (
                <div className="h-32 animate-pulse rounded-2xl bg-muted/70" />
              ) : recentTransactions.length === 0 ? (
                <p className="rounded-2xl bg-secondary/40 px-4 py-6 text-center text-sm text-muted-foreground">
                  No transactions have been recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {recentTransactions.slice(0, 5).map((transaction) => (
                    <li key={transaction.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {transaction.customer?.name ?? "Customer"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {transaction.packageName ?? "Catering package"} · {humanize(transaction.method)}
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                          {formatDateTime(transaction.paidAt || transaction.createdAt)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-heading text-base leading-none font-semibold text-foreground">
                          {formatCurrency(transaction.amount)}
                        </p>
                        <div className="mt-1.5 flex justify-end">
                          <TransactionStatusBadge status={transaction.status} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Shortcuts
            </p>
            <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
              {QUICK_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-2xl border border-border/80 bg-background/40 p-3.5 transition hover:border-primary/30 hover:bg-background"
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <item.icon className="size-4" />
                  </span>
                  <p className="mt-2.5 text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="mt-0.5 text-[0.7rem] leading-relaxed text-muted-foreground">{item.copy}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
