"use client";

import { useMemo } from "react";
import { CheckCircle2, CreditCard, ReceiptText, RefreshCw, Wallet } from "lucide-react";

import { TransactionStatusBadge } from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, formatDateTime, humanize } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CustomerPaymentsClient() {
  const { data, loading, error, reload } = useAsyncData(() => api.customer.payments(), []);

  const transactions = data ?? [];
  const summary = useMemo(() => {
    const paid = transactions.filter((item) => item.status === "paid");
    return {
      totalPaid: paid.reduce((sum, item) => sum + Number(item.amount ?? 0), 0),
      paidCount: paid.length,
      pendingCount: transactions.filter((item) => item.status === "pending").length,
    };
  }, [transactions]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Payment history
          </p>
          <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
            Every transaction, <span className="text-primary italic">clearly recorded.</span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            You only ever pay after an event is marked completed. All successful payments and gateway attempts are listed
            here.
          </p>
        </div>
        <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
          <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {loading && !data ? (
          <>
            <div className="h-[8.25rem] animate-pulse rounded-[1.4rem] bg-muted/70" />
            <div className="h-[8.25rem] animate-pulse rounded-[1.4rem] bg-muted/70" />
            <div className="h-[8.25rem] animate-pulse rounded-[1.4rem] bg-muted/70" />
          </>
        ) : (
          <>
            <StatCard
              label="Total paid"
              value={formatCurrency(summary.totalPaid)}
              hint="Across all completed events"
              icon={Wallet}
              tone="pine"
            />
            <StatCard
              label="Successful payments"
              value={summary.paidCount}
              hint="Verified by the payment gateway"
              icon={CheckCircle2}
              tone="cream"
            />
            <StatCard
              label="Pending attempts"
              value={summary.pendingCount}
              hint="Awaiting gateway confirmation"
              icon={CreditCard}
              tone="gold"
            />
          </>
        )}
      </div>

      {loading && !data ? (
        <TableSkeleton rows={4} columns={4} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load your payments" message={error} onRetry={reload} />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No payments yet"
          description="When you pay for a completed event, the transaction will show up here with its status and receipt details."
        />
      ) : (
        <div className="overflow-hidden rounded-[1.5rem] border border-border/80 bg-card">
          <div className="hidden grid-cols-[1.2fr_1fr_0.8fr_0.9fr_0.8fr] gap-4 border-b border-border/70 bg-secondary/35 px-5 py-3 text-[0.64rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:grid">
            <span>Transaction</span>
            <span>Package / booking</span>
            <span>Method</span>
            <span>Date</span>
            <span className="text-right">Amount / status</span>
          </div>
          <ul className={cn("divide-y divide-border/70 transition-opacity", loading && "opacity-60")}>
            {transactions.map((transaction) => (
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
                <p className="truncate font-medium text-foreground">{transaction.packageName ?? "Catering package"}</p>
                <p className="text-xs text-muted-foreground">{humanize(transaction.method)}</p>
                <div className="text-xs text-muted-foreground">
                  <p>{formatDateTime(transaction.paidAt || transaction.createdAt)}</p>
                </div>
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

      <p className="rounded-2xl bg-secondary/50 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-semibold text-foreground">How payment works:</span> you never pay an advance. After the
        catering manager marks your event as Completed, the full amount becomes payable from the booking details page.
        Duplicate payments for the same booking are automatically blocked.
      </p>
    </div>
  );
}
