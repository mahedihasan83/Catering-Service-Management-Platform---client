"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarRange, Clock, MapPin, RefreshCw, Users } from "lucide-react";

import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types";

type Scope = "all" | "upcoming" | "ongoing" | "completed";

const SCOPES: Array<{ value: Scope; label: string; hint: string }> = [
  { value: "all", label: "All events", hint: "Everything in your pipeline" },
  { value: "upcoming", label: "Upcoming", hint: "Confirmed events ahead" },
  { value: "ongoing", label: "Ongoing", hint: "Preparation & in-progress events" },
  { value: "completed", label: "Completed", hint: "Served events" },
];

function groupByMonth(bookings: Booking[]): Array<[string, Booking[]]> {
  const groups = new Map<string, Booking[]>();
  for (const booking of bookings) {
    const date = new Date(booking.eventDate);
    const key = Number.isNaN(date.getTime())
      ? "Scheduled"
      : date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    groups.set(key, [...(groups.get(key) ?? []), booking]);
  }
  return Array.from(groups.entries());
}

export function ManagerEventsClient() {
  const [scope, setScope] = useState<Scope>("all");
  const { data, loading, error, reload } = useAsyncData(() => api.manager.events.list(scope), [scope]);

  const events = data?.items ?? [];
  const grouped = useMemo(() => groupByMonth(events), [events]);

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Event schedule
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Your events, <span className="text-primary italic">month by month.</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              An agenda view of confirmed, ongoing and completed events so nothing slips through on event day.
            </p>
          </div>
          <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-4">
          {SCOPES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setScope(item.value)}
              aria-pressed={scope === item.value}
              className={cn(
                "rounded-2xl border p-3.5 text-left transition",
                scope === item.value
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_18px_35px_-22px_rgba(31,77,58,0.9)]"
                  : "border-border/80 bg-background/60 hover:border-primary/30",
              )}
            >
              <p className="text-sm font-semibold">{item.label}</p>
              <p
                className={cn(
                  "mt-0.5 text-[0.7rem]",
                  scope === item.value ? "text-primary-foreground/70" : "text-muted-foreground",
                )}
              >
                {item.hint}
              </p>
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={5} columns={4} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load your events" message={error} onRetry={reload} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title={
            scope === "all"
              ? "No events scheduled yet"
              : scope === "upcoming"
                ? "No upcoming events"
                : scope === "ongoing"
                  ? "No events in progress"
                  : "No completed events yet"
          }
          description="Once you accept booking requests, confirmed events will be organised here by month and date."
          action={
            <Button render={<Link href="/dashboard/manager/bookings" />} variant="outline" className="h-10 rounded-full px-5">
              Review booking requests
            </Button>
          }
        />
      ) : (
        <div className={cn("space-y-7 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
          {grouped.map(([month, monthEvents]) => (
            <section key={month}>
              <div className="flex items-center gap-3">
                <h3 className="font-heading text-xl font-medium text-foreground">{month}</h3>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[0.68rem] font-semibold text-secondary-foreground">
                  {monthEvents.length} {monthEvents.length === 1 ? "event" : "events"}
                </span>
                <span className="h-px flex-1 bg-border/80" aria-hidden="true" />
              </div>

              <ol className="mt-4 space-y-3">
                {monthEvents.map((event) => {
                  const date = new Date(event.eventDate);
                  const valid = !Number.isNaN(date.getTime());
                  return (
                    <li key={event.id}>
                      <Link
                        href={`/dashboard/manager/bookings/${event.id}`}
                        className="group flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4 transition hover:border-primary/30 hover:shadow-[0_18px_36px_-30px_rgba(24,45,35,0.5)] sm:flex-row sm:items-center"
                      >
                        <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                          <span className="font-heading text-2xl leading-none font-semibold">
                            {valid ? date.getDate() : "—"}
                          </span>
                          <span className="mt-0.5 text-[0.62rem] font-semibold tracking-[0.14em] text-gold uppercase">
                            {valid ? date.toLocaleDateString("en-US", { month: "short" }) : "TBD"}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-foreground group-hover:text-primary">
                              {event.package?.name ?? "Catering package"}
                            </p>
                            <BookingStatusBadge status={event.status} />
                            <PaymentStatusBadge status={event.paymentStatus} />
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                              <UserAvatar
                                name={event.customer?.name}
                                image={event.customer?.image}
                                className="size-4 text-[8px]"
                              />
                              {event.customer?.name ?? "Customer"}
                            </span>
                            {event.eventType && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="size-3.5" /> {event.eventType}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Users className="size-3.5" /> {event.guestCount} guests
                            </span>
                          </div>
                          <p className="mt-1 flex items-start gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="mt-0.5 size-3.5 shrink-0" /> {event.location}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
                          <p className="font-heading text-lg leading-none font-semibold text-foreground">
                            {formatCurrency(event.totalAmount)}
                          </p>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                            Open event <ArrowUpRight className="size-3.5" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
