"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, RefreshCw, Users } from "lucide-react";

import { Pagination } from "@/components/dashboard/pagination";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { SafeImage } from "@/components/site/safe-image";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { BOOKING_STATUS_LABELS, formatCurrency, formatDate } from "@/lib/format";
import type { BookingStatus } from "@/types";

const PAGE_SIZE = 8;

const FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All bookings" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparation", label: "Preparation" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

export function CustomerBookingsClient() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useAsyncData(
    () => api.customer.bookings({ status: status || undefined, page, limit: PAGE_SIZE }),
    [status, page],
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
      <div className="flex flex-col gap-4 rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              My bookings
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Every event request, <span className="text-primary italic">in one place.</span>
            </h2>
          </div>
          <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter bookings by status">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={status === filter.value}
              onClick={() => changeStatus(filter.value)}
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
        <ErrorState title="We couldn't load your bookings" message={error} onRetry={reload} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={status ? `No ${BOOKING_STATUS_LABELS[status as BookingStatus]?.toLowerCase() ?? status} bookings` : "No bookings yet"}
          description={
            status
              ? "Nothing matches this status right now. Try another filter or view all bookings."
              : "Explore verified catering packages and submit your first event request — no advance payment needed."
          }
          action={
            status ? (
              <Button onClick={() => changeStatus("")} variant="outline" className="h-10 rounded-full px-5">
                View all bookings
              </Button>
            ) : (
              <Button render={<Link href="/dashboard/customer/packages" />} className="h-10 rounded-full px-5">
                Explore packages
              </Button>
            )
          }
        />
      ) : (
        <div className="rounded-[1.5rem] border border-border/80 bg-card p-4 sm:p-5">
          <div className={`space-y-3 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            {bookings.map((booking) => (
              <Link
                key={booking.id}
                href={`/dashboard/customer/bookings/${booking.id}`}
                className="group flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/40 p-4 transition hover:border-primary/30 hover:bg-card hover:shadow-[0_18px_36px_-30px_rgba(24,45,35,0.5)] md:flex-row md:items-center"
              >
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-secondary md:w-36">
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
                    <span>{booking.bookingCode ? `#${booking.bookingCode} · ` : ""}{booking.eventType || "Event"}</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarCheck className="size-3.5" /> {formatDate(booking.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" /> {booking.guestCount} guests
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{booking.location}</p>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3 md:flex-col md:items-end md:gap-1.5 md:border-t-0 md:pt-0">
                  <div className="text-left md:text-right">
                    <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Total
                    </p>
                    <p className="font-heading text-xl leading-none font-semibold text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    View details <ArrowUpRight className="size-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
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
