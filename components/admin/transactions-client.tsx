"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  IndianRupee,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Pagination } from "@/components/dashboard/pagination";
import { StatCard } from "@/components/dashboard/stat-card";
import { TransactionStatusBadge } from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime, humanize } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types";

const PAGE_SIZE = 10;

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

function TransactionDetailDialog({
  transactionId,
  fallback,
  onClose,
}: {
  transactionId: string | null;
  fallback: Transaction | null;
  onClose: () => void;
}) {
  const { data, loading, error, reload } = useAsyncData(
    () => (transactionId ? api.admin.transactions.get(transactionId) : Promise.resolve(null)),
    [transactionId],
  );

  const tx = data ?? (transactionId && fallback?.id === transactionId ? fallback : null);

  const copyId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Transaction ID copied");
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  return (
    <Dialog open={Boolean(transactionId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[1.5rem] p-5 sm:max-w-lg sm:p-6">
        <DialogHeader>
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <CreditCard className="size-5" />
          </span>
          <DialogTitle className="mt-2 font-heading text-2xl font-medium text-foreground">Transaction detail</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Gateway reference and booking linkage for this payment record.
          </DialogDescription>
        </DialogHeader>

        {error && !data && !tx ? (
          <ErrorState title="We couldn't load this transaction" message={error} onRetry={reload} />
        ) : !tx ? (
          <div className="space-y-3">
            <div className="h-24 animate-pulse rounded-2xl bg-muted/70" />
            <div className="h-40 animate-pulse rounded-2xl bg-muted/70" />
          </div>
        ) : (
          <div className="mt-2 space-y-4">
            <div className="rounded-2xl bg-secondary/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Transaction ID
                </p>
                <TransactionStatusBadge status={tx.status} />
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <p className="font-mono text-sm font-semibold break-all text-foreground">{tx.transactionId}</p>
                <button
                  type="button"
                  onClick={() => copyId(tx.transactionId)}
                  aria-label="Copy transaction ID"
                  className="shrink-0 rounded-full p-1.5 text-muted-foreground transition hover:bg-card hover:text-primary"
                >
                  <Copy className="size-3.5" />
                </button>
              </div>
              <p className="mt-3 font-heading text-3xl leading-none font-semibold text-foreground">
                {formatCurrency(tx.amount)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {humanize(tx.method)} · {formatDateTime(tx.paidAt || tx.createdAt)}
              </p>
            </div>

            <div className="grid gap-2.5 text-sm">
              <div className="flex items-start justify-between gap-4 rounded-xl bg-background px-4 py-2.5">
                <span className="text-muted-foreground">Customer</span>
                <span className="text-right font-medium text-foreground">{tx.customer?.name ?? "Customer"}</span>
              </div>
              {tx.customer?.email && (
                <div className="flex items-start justify-between gap-4 rounded-xl bg-background px-4 py-2.5">
                  <span className="text-muted-foreground">Email</span>
                  <span className="text-right text-xs break-all text-foreground">{tx.customer.email}</span>
                </div>
              )}
              <div className="flex items-start justify-between gap-4 rounded-xl bg-background px-4 py-2.5">
                <span className="text-muted-foreground">Package</span>
                <span className="text-right font-medium text-foreground">{tx.packageName ?? "Catering package"}</span>
              </div>
              <div className="flex items-start justify-between gap-4 rounded-xl bg-background px-4 py-2.5">
                <span className="text-muted-foreground">Manager</span>
                <span className="text-right font-medium text-foreground">
                  {tx.manager?.businessName || tx.manager?.name || "Catering manager"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 rounded-xl bg-background px-4 py-2.5">
                <span className="text-muted-foreground">Booking</span>
                <span className="text-right font-mono text-xs break-all text-foreground">
                  {tx.bookingCode ? `#${tx.bookingCode}` : tx.bookingId}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 rounded-xl bg-background px-4 py-2.5">
                <span className="text-muted-foreground">Created</span>
                <span className="text-right text-xs text-foreground">{formatDateTime(tx.createdAt)}</span>
              </div>
              {tx.paidAt && (
                <div className="flex items-start justify-between gap-4 rounded-xl bg-background px-4 py-2.5">
                  <span className="text-muted-foreground">Paid at</span>
                  <span className="text-right text-xs text-foreground">{formatDateTime(tx.paidAt)}</span>
                </div>
              )}
            </div>

            {tx.gatewayResponse && Object.keys(tx.gatewayResponse).length > 0 && (
              <div>
                <p className="mb-1.5 text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Gateway response
                </p>
                <pre className="max-h-48 overflow-auto rounded-2xl bg-sidebar p-4 font-mono text-[0.68rem] leading-relaxed text-sidebar-foreground">
                  {JSON.stringify(tx.gatewayResponse, null, 2)}
                </pre>
              </div>
            )}

            {loading && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <RefreshCw className="size-3.5 animate-spin" /> Refreshing from server…
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AdminTransactionsClient() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailFallback, setDetailFallback] = useState<Transaction | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, loading, error, reload } = useAsyncData(
    () =>
      api.admin.transactions.list({
        status: status || undefined,
        search: search || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    [status, search, page],
  );

  const {
    data: awaitingData,
    loading: awaitingLoading,
    error: awaitingError,
    reload: reloadAwaiting,
  } = useAsyncData(
    () => api.admin.bookings.list({ status: "completed", paymentStatus: "unpaid", page: 1, limit: 100 }),
    [],
  );

  const summary = data?.summary;
  const transactions = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const hasFilters = Boolean(search || status);
  const awaitingBookings = awaitingData?.items ?? [];
  const awaitingTotal = awaitingData?.total ?? 0;
  const awaitingAmount = awaitingBookings.reduce((sum, booking) => sum + (booking.totalAmount ?? 0), 0);

  const openDetail = (transaction: Transaction) => {
    setDetailFallback(transaction);
    setDetailId(transaction.id);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Financial ledger
          </p>
          <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
            Transactions &amp; <span className="text-primary italic">platform revenue.</span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Every payment attempt recorded by the gateway across all catering partners, with live status straight from
            server-side verification.
          </p>
        </div>
        <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
          <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {loading && !data ? (
          Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-[8.25rem] animate-pulse rounded-[1.4rem] bg-muted/70" />
          ))
        ) : (
          <>
            <StatCard
              label="Total revenue"
              value={formatCurrency(summary?.totalRevenue ?? 0)}
              hint="Verified paid transactions"
              icon={IndianRupee}
              tone="pine"
            />
            <StatCard
              label="Successful"
              value={summary?.successful ?? 0}
              hint="Paid and confirmed"
              icon={CheckCircle2}
              tone="cream"
            />
            <StatCard
              label="Pending"
              value={summary?.pending ?? 0}
              hint="Awaiting gateway confirmation"
              icon={Clock}
              tone="gold"
            />
            <StatCard
              label="Failed"
              value={summary?.failed ?? 0}
              hint="Unsuccessful attempts"
              icon={XCircle}
              tone="terracotta"
            />
            <StatCard
              label="Refunded"
              value={summary?.refunded ?? 0}
              hint="Returned to customers"
              icon={RotateCcw}
              tone="cream"
            />
          </>
        )}
      </div>

      <section className="rounded-[1.5rem] border border-gold/40 bg-gold-soft/35 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-[0.66rem] font-semibold tracking-[0.14em] text-gold-foreground uppercase">
              <Clock className="size-3.5" /> Completed events · awaiting payment
            </p>
            <h3 className="mt-1 font-heading text-xl font-medium text-foreground">
              Served events that still need a verified payment.
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              These bookings are marked completed by their manager but have no verified transaction yet. Customers pay
              in full from their booking page — payment status can only change through the gateway.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
            <span className="rounded-full bg-card px-3 py-1.5 shadow-xs">
              {awaitingLoading && !awaitingData ? "Loading…" : `${awaitingTotal} awaiting`}
            </span>
            <span className="rounded-full bg-card px-3 py-1.5 shadow-xs">{formatCurrency(awaitingAmount)}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={reloadAwaiting}
              disabled={awaitingLoading}
              className="h-9 rounded-full px-3.5 text-xs"
            >
              <RefreshCw className={cn("size-3.5", awaitingLoading && "animate-spin")} /> Refresh
            </Button>
          </div>
        </div>

        {awaitingLoading && !awaitingData ? (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-20 animate-pulse rounded-2xl bg-card/70" />
            ))}
          </div>
        ) : awaitingError && !awaitingData ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card/70 px-4 py-3 text-sm text-muted-foreground">
            <span>{awaitingError}</span>
            <Button variant="outline" size="sm" onClick={reloadAwaiting} className="h-8 rounded-full px-3 text-xs">
              Try again
            </Button>
          </div>
        ) : awaitingBookings.length === 0 ? (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-card/70 px-4 py-3 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-primary" /> No completed events are waiting on payment right
            now.
          </p>
        ) : (
          <>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {awaitingBookings.slice(0, 6).map((booking) => (
                <li
                  key={booking.id}
                  className="rounded-2xl border border-gold/25 bg-card/80 px-4 py-3 text-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {booking.customer?.name ?? "Customer"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {booking.package?.name ?? "Catering package"}
                      </p>
                    </div>
                    <p className="shrink-0 font-heading text-base font-semibold text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </p>
                  </div>
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] text-muted-foreground">
                    <span>Event {formatDate(booking.eventDate)}</span>
                    <span>{booking.manager?.businessName || booking.manager?.name || "Manager"}</span>
                    {booking.bookingCode && <span className="font-mono">#{booking.bookingCode}</span>}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {awaitingTotal > awaitingBookings.length
                  ? `Showing ${Math.min(6, awaitingBookings.length)} of ${awaitingTotal} — open booking oversight to review all.`
                  : `${awaitingTotal} completed ${awaitingTotal === 1 ? "event" : "events"} awaiting payment.`}
              </span>
              <Link href="/dashboard/admin/bookings" className="font-semibold text-primary underline-offset-4 hover:underline">
                Open booking oversight
              </Link>
            </div>
          </>
        )}
      </section>

      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by transaction ID, customer, package or booking code…"
              aria-label="Search transactions"
              className="input-base h-11 pr-10 pl-10"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput("")}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-secondary/60 px-4 text-sm font-medium text-secondary-foreground">
            {loading && !data ? "Loading…" : `${total} ${total === 1 ? "transaction" : "transactions"}`}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              aria-pressed={status === tab.value}
              className={
                status === tab.value
                  ? "rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
                  : "rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground/75 transition hover:border-primary/30 hover:text-primary"
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={7} columns={5} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load transactions" message={error} onRetry={reload} />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={hasFilters ? "No transactions match your filters" : "No transactions yet"}
          description={
            hasFilters
              ? "Try a different status tab or clear your search."
              : "When customers pay for completed events, verified payment records will appear here."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setStatus("");
                  setPage(1);
                }}
                className="h-10 rounded-full px-5"
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-[1.5rem] border border-border/80 bg-card">
            <div className="hidden grid-cols-[1.25fr_1.1fr_0.8fr_0.9fr_0.8fr_auto] gap-4 border-b border-border/70 bg-secondary/35 px-5 py-3 text-[0.64rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:grid">
              <span>Transaction</span>
              <span>Customer &amp; package</span>
              <span>Manager</span>
              <span>Method / date</span>
              <span>Amount / status</span>
              <span className="text-right">Detail</span>
            </div>
            <ul className={cn("divide-y divide-border/70 transition-opacity", loading && "opacity-60")}>
              {transactions.map((transaction) => (
                <li
                  key={transaction.id}
                  className="grid gap-2 px-5 py-4 text-sm lg:grid-cols-[1.25fr_1.1fr_0.8fr_0.9fr_0.8fr_auto] lg:items-center lg:gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold break-all text-foreground">{transaction.transactionId}</p>
                    <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                      {transaction.bookingCode ? `Booking #${transaction.bookingCode}` : `Booking ${transaction.bookingId}`}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{transaction.customer?.name ?? "Customer"}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {transaction.packageName ?? "Catering package"}
                    </p>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {transaction.manager?.businessName || transaction.manager?.name || "—"}
                  </p>
                  <div className="text-xs text-muted-foreground">
                    <p className="font-medium text-foreground">{humanize(transaction.method)}</p>
                    <p className="mt-0.5">{formatDateTime(transaction.paidAt || transaction.createdAt)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:gap-1.5">
                    <p className="font-heading text-lg leading-none font-semibold text-foreground">
                      {formatCurrency(transaction.amount)}
                    </p>
                    <TransactionStatusBadge status={transaction.status} />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openDetail(transaction)}
                      className="h-9 rounded-full px-4 text-xs font-semibold"
                    >
                      View
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} disabled={loading} />
        </>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl bg-secondary/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-gold" />
        <p>
          Platform revenue reflects only transactions verified as paid by the payment gateway. Pending or failed attempts
          are never counted as income, and no one can manually override a payment status.
        </p>
      </div>

      <TransactionDetailDialog
        transactionId={detailId}
        fallback={detailFallback}
        onClose={() => {
          setDetailId(null);
          setDetailFallback(null);
        }}
      />
    </div>
  );
}
