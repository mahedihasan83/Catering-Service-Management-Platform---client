"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, ClipboardList, RefreshCw, Search, Users, X } from "lucide-react";

import { Pagination } from "@/components/dashboard/pagination";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { SafeImage } from "@/components/site/safe-image";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

const FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All requests" },
  { value: "pending", label: "Pending review" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparation", label: "Preparation" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

export function ManagerBookingsClient() {
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, loading, error, reload } = useAsyncData(
    () =>
      api.manager.bookings.list({
        status: status || undefined,
        search: search || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    [status, search, page],
  );

  const bookings = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const changeStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Booking requests
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Requests from <span className="text-primary italic">your customers.</span>
            </h2>
          </div>
          <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by customer, package, booking code or venue…"
              aria-label="Search booking requests"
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
          <div className="flex items-center rounded-2xl bg-secondary/60 px-4 text-sm font-medium text-secondary-foreground">
            {loading && !data ? "Loading…" : `${total} ${total === 1 ? "request" : "requests"}`}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => changeStatus(filter.value)}
              aria-pressed={status === filter.value}
              className={
                status === filter.value
                  ? "rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
                  : "rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground/75 transition hover:border-primary/30 hover:text-primary"
              }
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={5} columns={4} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load booking requests" message={error} onRetry={reload} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={search || status ? "No requests match your filters" : "No booking requests yet"}
          description={
            search || status
              ? "Try a different status filter or clear your search to see more requests."
              : "Once customers request one of your published packages, the request will appear here for review."
          }
          action={
            search || status ? (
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
            ) : (
              <Button render={<Link href="/dashboard/manager/packages" />} className="h-10 rounded-full px-5">
                View my packages
              </Button>
            )
          }
        />
      ) : (
        <div className="rounded-[1.5rem] border border-border/80 bg-card p-4 sm:p-5">
          <div className={cn("space-y-3 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
            {bookings.map((booking) => (
              <Link
                key={booking.id}
                href={`/dashboard/manager/bookings/${booking.id}`}
                className="group flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/40 p-4 transition hover:border-primary/30 hover:bg-card hover:shadow-[0_18px_36px_-30px_rgba(24,45,35,0.5)] lg:flex-row lg:items-center"
              >
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-secondary lg:w-32">
                  <SafeImage src={booking.package?.image} alt={booking.package?.name ?? "Catering package"} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-lg leading-snug font-medium text-foreground group-hover:text-primary">
                      {booking.package?.name ?? "Catering package"}
                    </h3>
                    <BookingStatusBadge status={booking.status} />
                    <PaymentStatusBadge status={booking.paymentStatus} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <UserAvatar name={booking.customer?.name} image={booking.customer?.image} className="size-4 text-[8px]" />
                      {booking.customer?.name ?? "Customer"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarCheck className="size-3.5" /> {formatDate(booking.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" /> {booking.guestCount} guests
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {booking.bookingCode ? `#${booking.bookingCode} · ` : ""}
                    {booking.location}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3 lg:flex-col lg:items-end lg:gap-1.5 lg:border-t-0 lg:pt-0">
                  <div className="text-left lg:text-right">
                    <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Total
                    </p>
                    <p className="font-heading text-xl leading-none font-semibold text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    {booking.status === "pending" ? "Review request" : "Open booking"}{" "}
                    <ArrowUpRight className="size-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-4">
            <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} disabled={loading} />
          </div>
        </div>
      )}
    </div>
  );
}
