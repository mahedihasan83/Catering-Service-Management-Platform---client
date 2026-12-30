"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  ReceiptText,
  RefreshCw,
  Wallet,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { PaymentStatusBadge, TransactionStatusBadge } from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime, humanize } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ManagerPaymentsClient() {
  const { data, loading, error, reload } = useAsyncData(() => api.manager.payments(), []);

  const summary = data?.summary;
  const items = data?.items ?? [];
  const awaiting = summary?.awaitingPaymentBookings ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Payments &amp; revenue
          </p>
          <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
            Revenue you can <span className="text-primary italic">count on.</span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Verified customer payments and completed events awaiting payment. Payment status comes directly from the
            gateway — never edited manually.
          </p>
        </div>
        <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
          <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !data ? (
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-[8.25rem] animate-pulse rounded-[1.4rem] bg-muted/70" />
          ))
        ) : (
          <>
            <StatCard
              label="Total received"
              value={formatCurrency(summary?.totalReceived ?? 0)}
              hint="Verified payments from customers"
              icon={IndianRupee}
              tone="pine"
            />
            <StatCard
              label="Successful transactions"
              value={summary?.successfulTransactions ?? 0}
              hint="Paid and confirmed by gateway"
              icon={CheckCircle2}
              tone="cream"
            />
            <StatCard
              label="Pending amount"
              value={formatCurrency(summary?.pendingAmount ?? 0)}
              hint="Awaiting payment for completed events"
              icon={Clock}
              tone="gold"
            />
            <StatCard
              label="Awaiting payment"
              value={awaiting.length}
              hint="Completed events not yet paid"
              icon={Wallet}
              tone="terracotta"
            />
          </>
        )}
      </div>

      {/* Awaiting payment */}
      <section className="rounded-[1.5rem] border border-gold/35 bg-gradient-to-br from-gold-soft/45 to-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-gold-foreground uppercase">
              Follow-up needed
            </p>
            <h3 className="mt-1 font-heading text-xl font-medium text-foreground">
              Completed events awaiting customer payment
            </h3>
          </div>
          <span className="rounded-full bg-card/80 px-3 py-1 text-xs font-semibold text-foreground">
            {awaiting.length} {awaiting.length === 1 ? "booking" : "bookings"}
          </span>
        </div>

        <div className="mt-4">
          {loading && !data ? (
            <div className="h-24 animate-pulse rounded-2xl bg-muted/70" />
          ) : awaiting.length === 0 ? (
            <p className="rounded-2xl bg-card/70 px-4 py-6 text-center text-sm text-muted-foreground">
              All completed events have been paid. Nothing to follow up on right now.
            </p>
          ) : (
            <ul className="grid gap-2.5 md:grid-cols-2">
              {awaiting.map((booking) => (
                <li key={booking.id}>
                  <Link
                    href={`/dashboard/manager/bookings/${booking.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/90 px-4 py-3 transition hover:border-primary/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {booking.package?.name ?? "Catering package"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {booking.customer?.name ?? "Customer"} · {formatDate(booking.eventDate)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-heading text-lg leading-none font-semibold text-foreground">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                      <div className="mt-1.5 flex justify-end">
                        <PaymentStatusBadge status={booking.paymentStatus} />
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="mt-3 text-[0.7rem] leading-relaxed text-gold-foreground/85">
          Customers pay the full amount from their dashboard after you mark an event as completed. You can&apos;t mark a
          booking as paid yourself.
        </p>
      </section>

      {/* Transactions */}
      <section>
        <h3 className="mb-3 font-heading text-xl font-medium text-foreground">All transactions</h3>
        {loading && !data ? (
          <TableSkeleton rows={5} columns={4} />
        ) : error && !data ? (
          <ErrorState title="We couldn't load your payments" message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No transactions yet"
            description="Once a customer pays for a completed event, the verified transaction will be listed here."
          />
        ) : (
          <div className="overflow-hidden rounded-[1.5rem] border border-border/80 bg-card">
            <div className="hidden grid-cols-[1.2fr_1fr_0.8fr_0.9fr_0.8fr] gap-4 border-b border-border/70 bg-secondary/35 px-5 py-3 text-[0.64rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:grid">
              <span>Transaction</span>
              <span>Customer / package</span>
              <span>Method</span>
              <span>Date</span>
              <span className="text-right">Amount / status</span>
            </div>
            <ul className="divide-y divide-border/70">
              {items.map((transaction) => (
                <li
                  key={transaction.id}
                  className="grid gap-2 px-5 py-4 text-sm lg:grid-cols-[1.2fr_1fr_0.8fr_0.9fr_0.8fr] lg:items-center lg:gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold break-all text-foreground">
                      {transaction.transactionId}
                    </p>
                    <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                      {transaction.bookingCode ? `Booking #${transaction.bookingCode}` : `Booking ${transaction.bookingId}`}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{transaction.customer?.name ?? "Customer"}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {transaction.packageName ?? "Catering package"}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">{humanize(transaction.method)}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(transaction.paidAt || transaction.createdAt)}
                  </p>
                  <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-end lg:gap-1.5">
                    <p className="font-heading text-lg leading-none font-semibold text-foreground">
                      {formatCurrency(transaction.amount)}
                    </p>
                    <TransactionStatusBadge status={transaction.status} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-secondary/45 px-4 py-3 text-xs text-muted-foreground">
        <span>Looking for a specific booking&apos;s payment details?</span>
        <Link
          href="/dashboard/manager/bookings"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
        >
          Open booking requests <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
