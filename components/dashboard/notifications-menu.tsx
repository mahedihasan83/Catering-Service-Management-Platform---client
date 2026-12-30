"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Flag,
  RefreshCw,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking, Role } from "@/types";

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  href: string;
  icon: LucideIcon;
  tone: string;
}

function eventTime(booking: Booking, status = booking.status): string {
  const entry = booking.timeline?.find((item) => item.status === status);
  return entry?.at ?? booking.updatedAt ?? booking.createdAt;
}

function customerNotification(booking: Booking): NotificationItem {
  const pkg = booking.package?.name ?? "Catering package";
  const href = `/dashboard/customer/bookings/${booking.id}`;
  const event = `${formatDate(booking.eventDate)} · ${booking.guestCount} guests`;

  switch (booking.status) {
    case "confirmed":
      return {
        id: `${booking.id}-confirmed`,
        title: "Booking accepted — quotation ready",
        description: `${pkg} (${event}). ${booking.managerNote || "Download your quotation PDF from the booking page."}`,
        time: eventTime(booking),
        href,
        icon: CheckCircle2,
        tone: "bg-success/15 text-success",
      };
    case "preparation":
      return {
        id: `${booking.id}-preparation`,
        title: "Preparation has started",
        description: `${pkg} (${event}) is being prepared by the catering team.`,
        time: eventTime(booking),
        href,
        icon: CalendarCheck,
        tone: "bg-secondary text-primary",
      };
    case "in_progress":
      return {
        id: `${booking.id}-in-progress`,
        title: "Your event is in progress",
        description: `${pkg} (${event}) is underway. You can pay once the manager marks it completed.`,
        time: eventTime(booking),
        href,
        icon: CalendarCheck,
        tone: "bg-secondary text-primary",
      };
    case "rejected":
      return {
        id: `${booking.id}-rejected`,
        title: "Booking request declined",
        description: `${pkg}: ${booking.rejectionReason || "The manager could not accept this event."}`,
        time: eventTime(booking),
        href,
        icon: XCircle,
        tone: "bg-destructive/10 text-destructive",
      };
    case "cancelled":
      return {
        id: `${booking.id}-cancelled`,
        title: "Booking cancelled",
        description: `${pkg} (${event}) was cancelled.`,
        time: eventTime(booking),
        href,
        icon: XCircle,
        tone: "bg-muted text-muted-foreground",
      };
    case "completed": {
      if (booking.paymentStatus === "paid") {
        return {
          id: `${booking.id}-paid`,
          title: "Payment received — thank you",
          description: `Your full payment of ${formatCurrency(booking.totalAmount)} for ${pkg} is verified.`,
          time: booking.payment?.paidAt ?? eventTime(booking),
          href,
          icon: CheckCircle2,
          tone: "bg-success/15 text-success",
        };
      }
      if (booking.paymentStatus === "failed") {
        return {
          id: `${booking.id}-payment-failed`,
          title: "Payment attempt failed",
          description: `${pkg} is completed and still awaiting payment. You can safely retry from your booking page.`,
          time: eventTime(booking),
          href,
          icon: XCircle,
          tone: "bg-destructive/10 text-destructive",
        };
      }
      if (booking.paymentStatus === "pending") {
        return {
          id: `${booking.id}-payment-pending`,
          title: "Payment is being verified",
          description: `We're waiting for the gateway to confirm your payment for ${pkg}.`,
          time: eventTime(booking),
          href,
          icon: Clock,
          tone: "bg-secondary text-primary",
        };
      }
      return {
        id: `${booking.id}-payment-due`,
        title: "Event completed — payment is now due",
        description: `${pkg} (${event}) is complete. Pay the full amount of ${formatCurrency(booking.totalAmount)} now.`,
        time: eventTime(booking),
        href,
        icon: CreditCard,
        tone: "bg-gold-soft text-gold-foreground",
      };
    }
    default:
      return {
        id: `${booking.id}-pending`,
        title: "Booking request submitted",
        description: `${pkg} (${event}) is waiting for the manager's review.`,
        time: booking.createdAt,
        href,
        icon: Clock,
        tone: "bg-gold-soft text-gold-foreground",
      };
  }
}

function managerNotification(booking: Booking): NotificationItem | null {
  const pkg = booking.package?.name ?? "Catering package";
  const customer = booking.customer?.name ?? "A customer";
  const href = `/dashboard/manager/bookings/${booking.id}`;
  const event = `${formatDate(booking.eventDate)} · ${booking.guestCount} guests`;

  switch (booking.status) {
    case "pending":
      return {
        id: `${booking.id}-pending`,
        title: "New booking request",
        description: `${customer} requested ${pkg} for ${event}. Review and respond while it's pending.`,
        time: booking.createdAt,
        href,
        icon: CalendarCheck,
        tone: "bg-gold-soft text-gold-foreground",
      };
    case "confirmed":
    case "preparation":
    case "in_progress":
      return {
        id: `${booking.id}-${booking.status}`,
        title:
          booking.status === "confirmed"
            ? "Confirmed event"
            : booking.status === "preparation"
              ? "Preparation in progress"
              : "Event in progress",
        description: `${customer} · ${pkg} (${event}).`,
        time: eventTime(booking),
        href,
        icon: CalendarCheck,
        tone: "bg-secondary text-primary",
      };
    case "cancelled":
      return {
        id: `${booking.id}-cancelled`,
        title: "Booking cancelled by customer",
        description: `${customer} cancelled ${pkg} (${event}).`,
        time: eventTime(booking),
        href,
        icon: XCircle,
        tone: "bg-muted text-muted-foreground",
      };
    case "completed": {
      if (booking.paymentStatus === "paid") {
        return {
          id: `${booking.id}-paid`,
          title: "Payment received",
          description: `${customer} paid ${formatCurrency(booking.totalAmount)} for ${pkg}.`,
          time: booking.payment?.paidAt ?? eventTime(booking),
          href,
          icon: CheckCircle2,
          tone: "bg-success/15 text-success",
        };
      }
      if (booking.paymentStatus === "failed") {
        return {
          id: `${booking.id}-payment-failed`,
          title: "Customer payment failed",
          description: `${customer} · ${pkg} still has ${formatCurrency(booking.totalAmount)} outstanding.`,
          time: eventTime(booking),
          href,
          icon: XCircle,
          tone: "bg-destructive/10 text-destructive",
        };
      }
      return {
        id: `${booking.id}-payment-due`,
        title: "Completed event awaiting payment",
        description: `${customer} · ${pkg} (${event}) is completed but has not paid ${formatCurrency(booking.totalAmount)} yet.`,
        time: eventTime(booking),
        href,
        icon: CreditCard,
        tone: "bg-gold-soft text-gold-foreground",
      };
    }
    default:
      return null;
  }
}

function adminNotification(booking: Booking): NotificationItem | null {
  const pkg = booking.package?.name ?? "Catering package";
  const customer = booking.customer?.name ?? "Customer";
  const href = "/dashboard/admin/bookings";
  const event = `${formatDate(booking.eventDate)} · ${booking.guestCount} guests`;

  if (booking.flagged) {
    return {
      id: `${booking.id}-flagged`,
      title: "Booking flagged for review",
      description: `${customer} · ${pkg}: ${booking.flagReason || "Flagged by an admin for follow-up."}`,
      time: booking.updatedAt ?? booking.createdAt,
      href,
      icon: Flag,
      tone: "bg-destructive/10 text-destructive",
    };
  }

  switch (booking.status) {
    case "pending":
      return {
        id: `${booking.id}-pending`,
        title: "New booking request",
        description: `${customer} requested ${pkg} for ${event}.`,
        time: booking.createdAt,
        href,
        icon: CalendarCheck,
        tone: "bg-gold-soft text-gold-foreground",
      };
    case "completed": {
      if (booking.paymentStatus === "paid") {
        return {
          id: `${booking.id}-paid`,
          title: "Payment verified",
          description: `${customer} paid ${formatCurrency(booking.totalAmount)} for ${pkg}.`,
          time: booking.payment?.paidAt ?? eventTime(booking),
          href,
          icon: CheckCircle2,
          tone: "bg-success/15 text-success",
        };
      }
      if (booking.paymentStatus === "failed") {
        return {
          id: `${booking.id}-payment-failed`,
          title: "Failed payment attempt",
          description: `${customer} · ${pkg} has a failed attempt and remains unpaid.`,
          time: eventTime(booking),
          href,
          icon: XCircle,
          tone: "bg-destructive/10 text-destructive",
        };
      }
      return {
        id: `${booking.id}-payment-due`,
        title: "Completed event awaiting payment",
        description: `${customer} · ${pkg} · ${formatCurrency(booking.totalAmount)} is unpaid.`,
        time: eventTime(booking),
        href,
        icon: CreditCard,
        tone: "bg-gold-soft text-gold-foreground",
      };
    }
    case "cancelled":
      return {
        id: `${booking.id}-cancelled`,
        title: "Booking cancelled",
        description: `${customer} cancelled ${pkg} (${event}).`,
        time: eventTime(booking),
        href,
        icon: XCircle,
        tone: "bg-muted text-muted-foreground",
      };
    default:
      return null;
  }
}

function buildNotifications(role: Role, bookings: Booking[]): NotificationItem[] {
  const items = bookings
    .map((booking) => {
      if (role === "customer") return customerNotification(booking);
      if (role === "manager") return managerNotification(booking);
      return adminNotification(booking);
    })
    .filter((item): item is NotificationItem => Boolean(item));

  return items
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 8);
}

async function loadBookings(role: Role): Promise<Booking[]> {
  if (role === "customer") {
    const result = await api.customer.bookings({ page: 1, limit: 10 });
    return result.items ?? [];
  }
  if (role === "manager") {
    const result = await api.manager.bookings.list({ page: 1, limit: 10 });
    return result.items ?? [];
  }

  const [latest, awaitingPayment] = await Promise.all([
    api.admin.bookings.list({ page: 1, limit: 10 }),
    api.admin.bookings.list({ status: "completed", paymentStatus: "unpaid", page: 1, limit: 6 }),
  ]);
  const byId = new Map<string, Booking>();
  for (const booking of [...(latest.items ?? []), ...(awaitingPayment.items ?? [])]) {
    byId.set(booking.id, booking);
  }
  return Array.from(byId.values());
}

export function NotificationsMenu({ role }: { role: Role }) {
  const { data, loading, error, reload } = useAsyncData(() => loadBookings(role), [role]);
  const notifications = useMemo(() => buildNotifications(role, data ?? []), [role, data]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Notifications"
        className="relative inline-flex size-10 items-center justify-center rounded-full border border-border/80 bg-card text-foreground/70 transition hover:border-primary/30 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <Bell className="size-4" />
        {notifications.length > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-gold px-1.5 py-0.5 text-[0.6rem] leading-none font-bold text-sidebar-primary-foreground ring-2 ring-background">
            {notifications.length > 9 ? "9+" : notifications.length}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-[min(23rem,calc(100vw-2rem))] rounded-2xl p-0 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Notifications</p>
            <p className="text-[0.68rem] text-muted-foreground">Latest booking, quotation and payment updates</p>
          </div>
          <button
            type="button"
            onClick={reload}
            aria-label="Refresh notifications"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-primary"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
          </button>
        </div>

        <div className="max-h-[22rem] overflow-y-auto p-2">
          {loading && !data ? (
            <div className="space-y-2 p-1">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-16 animate-pulse rounded-xl bg-muted/70" />
              ))}
            </div>
          ) : error && !data ? (
            <div className="p-3 text-center text-xs text-muted-foreground">
              <p>{error}</p>
              <button
                type="button"
                onClick={reload}
                className="mt-2 font-semibold text-primary underline-offset-4 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
                <Bell className="size-4" />
              </span>
              <p className="mt-3 text-sm font-medium text-foreground">You&apos;re all caught up</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Booking approvals, status updates and payment receipts will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-1">
              {notifications.map((item) => (
                <li key={item.id}>
                  <DropdownMenuItem
                    render={<Link href={item.href} />}
                    className="items-start gap-3 rounded-xl px-2.5 py-2.5 whitespace-normal"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
                        item.tone,
                      )}
                    >
                      <item.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <span className="text-xs font-semibold text-foreground">{item.title}</span>
                        <span className="text-[0.62rem] text-muted-foreground">{formatDateTime(item.time)}</span>
                      </span>
                      <span className="mt-0.5 block text-[0.7rem] leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </DropdownMenuItem>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
