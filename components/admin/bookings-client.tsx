"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Flag,
  FlagOff,
  Loader2,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { Pagination } from "@/components/dashboard/pagination";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
  TransactionStatusBadge,
} from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { UserAvatar } from "@/components/user-avatar";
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
import { formatCurrency, formatDate, formatDateTime, getErrorMessage, NEXT_EVENT_STATUS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types";

const PAGE_SIZE = 8;

const STATUS_FILTERS = [
  { value: "", label: "Any status" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparation", label: "Preparation" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_FILTERS = [
  { value: "", label: "Any payment" },
  { value: "unpaid", label: "Unpaid" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const NEXT_ACTION_COPY: Record<string, { label: string; confirmTitle: string; confirmText: string; success: string }> = {
  preparation: {
    label: "Start preparation",
    confirmTitle: "Start preparing for this event?",
    confirmText: "The customer will see the booking move into Preparation.",
    success: "Booking moved to Preparation",
  },
  in_progress: {
    label: "Mark as in progress",
    confirmTitle: "Mark this event as in progress?",
    confirmText: "The customer will see that catering service is being delivered today.",
    success: "Booking marked as In Progress",
  },
  completed: {
    label: "Mark as completed",
    confirmTitle: "Mark this event as completed?",
    confirmText:
      "This confirms the service has been delivered. The customer's full payment will unlock immediately — this cannot be undone.",
    success: "Event completed — payment is now unlocked for the customer",
  },
};

function InfoBlock({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl bg-secondary/35 px-4 py-3">
      <p className="flex items-center gap-1.5 text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {Icon && <Icon className="size-3.5 text-gold" />} {label}
      </p>
      <div className="mt-1 text-sm font-medium break-words text-foreground">{value || "—"}</div>
    </div>
  );
}

function BookingDetailsDialog({
  bookingId,
  onClose,
  onBookingChange,
}: {
  bookingId: string | null;
  onClose: () => void;
  onBookingChange: (booking: Booking) => void;
}) {
  const { data: booking, loading, error, reload, setData } = useAsyncData(
    () => (bookingId ? api.admin.bookings.get(bookingId) : Promise.resolve(null)),
    [bookingId],
  );
  const [reason, setReason] = useState("");
  const [flagBusy, setFlagBusy] = useState(false);
  const [flagError, setFlagError] = useState<string | null>(null);
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [advanceOpen, setAdvanceOpen] = useState(false);

  const payments =
    booking?.payments && booking.payments.length > 0
      ? booking.payments
      : booking?.payment
        ? [booking.payment]
        : [];

  const nextStatus = booking ? NEXT_EVENT_STATUS[booking.status] : undefined;
  const nextCopy = nextStatus ? NEXT_ACTION_COPY[nextStatus] : null;

  const applyBookingUpdate = (updated: Booking, fallbackStatus?: Booking["status"]) => {
    setData((prev) => (prev ? { ...prev, ...updated, status: updated?.status ?? fallbackStatus ?? prev.status } : prev));
    if (booking) {
      onBookingChange({ ...booking, ...updated, status: updated?.status ?? fallbackStatus ?? booking.status });
    }
  };

  const handleAccept = async () => {
    if (!booking) return;
    try {
      const updated = await api.admin.bookings.accept(booking.id);
      applyBookingUpdate(updated, "confirmed");
      toast.success("Booking accepted", {
        description: "The customer has been notified and the event is now confirmed.",
      });
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  const handleAdvance = async () => {
    if (!booking || !nextStatus) return;
    try {
      const updated = await api.admin.bookings.updateProgress(booking.id, nextStatus);
      applyBookingUpdate(updated, nextStatus);
      toast.success(nextCopy?.success ?? "Booking updated");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  const handleFlag = async (flagged: boolean) => {
    if (!booking) return;
    const trimmed = reason.trim();
    if (flagged && trimmed.length < 5) {
      setFlagError("Add a short reason (at least 5 characters) so the admin team understands the concern.");
      return;
    }
    setFlagBusy(true);
    setFlagError(null);
    try {
      const updated = await api.admin.bookings.flag(booking.id, {
        flagged,
        reason: flagged ? trimmed : undefined,
      });
      setData((prev) => (prev ? { ...prev, ...updated, flagged: updated?.flagged ?? flagged } : prev));
      onBookingChange({ ...booking, ...updated, flagged: updated?.flagged ?? flagged });
      toast.success(flagged ? "Booking flagged for review" : "Flag removed from booking");
      setReason("");
    } catch (err) {
      const message = getErrorMessage(err);
      setFlagError(message);
      toast.error(message);
    } finally {
      setFlagBusy(false);
    }
  };

  return (
    <>
    <Dialog open={Boolean(bookingId)} onOpenChange={(open) => !flagBusy && !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[1.5rem] p-5 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-medium text-foreground">Booking details</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Full audit view of this booking — parties, event, pricing, payments and review flags.
          </DialogDescription>
        </DialogHeader>

        {loading && !booking ? (
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-2xl bg-muted/70" />
            <div className="h-48 animate-pulse rounded-2xl bg-muted/70" />
          </div>
        ) : error && !booking ? (
          <ErrorState title="We couldn't load this booking" message={error} onRetry={reload} />
        ) : booking ? (
          <div className="mt-2 space-y-5">
            
            <div className="rounded-2xl border border-border/80 bg-background/50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-xl leading-snug font-medium text-foreground">
                  {booking.package?.name ?? "Catering package"}
                </h3>
                <BookingStatusBadge status={booking.status} />
                <PaymentStatusBadge status={booking.paymentStatus} />
                {booking.flagged && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[0.65rem] font-semibold text-destructive">
                    <AlertTriangle className="size-3" /> Flagged
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {booking.bookingCode ? `Booking #${booking.bookingCode} · ` : ""}Created {formatDateTime(booking.createdAt)}
              </p>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Total</p>
                  <p className="font-heading text-xl leading-none font-semibold text-foreground">
                    {formatCurrency(booking.totalAmount)}
                  </p>
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">
                    {formatCurrency(booking.pricePerPerson)} × {booking.guestCount}
                  </p>
                </div>
                <div>
                  <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Event</p>
                  <p className="font-medium text-foreground">{formatDate(booking.eventDate)}</p>
                  <p className="mt-0.5 text-[0.7rem] text-muted-foreground">{booking.eventType || "Event"}</p>
                </div>
                <div>
                  <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Guests</p>
                  <p className="font-medium text-foreground">{booking.guestCount} guests</p>
                </div>
              </div>
            </div>

            
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/80 bg-card p-4">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Customer</p>
                <div className="mt-2.5 flex items-center gap-3">
                  <UserAvatar name={booking.customer?.name} image={booking.customer?.image} className="size-10 rounded-xl text-xs" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{booking.customer?.name ?? "Customer"}</p>
                    <p className="truncate text-xs text-muted-foreground">{booking.customer?.email ?? "No email"}</p>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Phone className="size-3.5 text-gold" /> {booking.contactPhone || booking.customer?.phone || "No phone"}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card p-4">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Manager</p>
                <div className="mt-2.5 flex items-center gap-3">
                  <UserAvatar
                    name={booking.manager?.businessName || booking.manager?.name}
                    image={booking.manager?.image}
                    className="size-10 rounded-xl text-xs"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {booking.manager?.businessName || booking.manager?.name || "Catering manager"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{booking.manager?.email ?? "No email"}</p>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Phone className="size-3.5 text-gold" /> {booking.manager?.contactNumber || "No phone"}
                  </p>
                </div>
              </div>
            </div>

            
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <InfoBlock label="Event location" value={booking.location} icon={MapPin} />
              </div>
              <InfoBlock label="Event type" value={booking.eventType} icon={UtensilsCrossed} />
              <InfoBlock label="Event date" value={formatDate(booking.eventDate)} icon={CalendarDays} />
              <div className="sm:col-span-2">
                <InfoBlock
                  label="Special instructions"
                  value={booking.specialInstructions || "None provided."}
                />
              </div>
            </div>

            {(booking.rejectionReason || booking.cancelReason || booking.managerNote) && (
              <div className="space-y-2 rounded-2xl bg-secondary/35 p-4 text-sm">
                {booking.managerNote && (
                  <p className="text-foreground/80">
                    <span className="font-semibold">Manager note:</span> {booking.managerNote}
                  </p>
                )}
                {booking.rejectionReason && (
                  <p className="text-destructive">
                    <span className="font-semibold">Rejection reason:</span> {booking.rejectionReason}
                  </p>
                )}
                {booking.cancelReason && (
                  <p className="text-muted-foreground">
                    <span className="font-semibold text-foreground">Cancellation reason:</span> {booking.cancelReason}
                  </p>
                )}
              </div>
            )}

            
            <div>
              <p className="flex items-center gap-1.5 text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <CreditCard className="size-3.5 text-gold" /> Payment records ({payments.length})
              </p>
              {payments.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-secondary/35 px-4 py-4 text-sm text-muted-foreground">
                  No payment attempts yet. Payment unlocks only after the manager marks the event completed.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/50 px-4 py-2.5 text-xs"
                    >
                      <span className="font-mono break-all text-foreground/80">{payment.transactionId}</span>
                      <span className="text-muted-foreground">
                        {formatCurrency(payment.amount)} · {formatDateTime(payment.paidAt || payment.createdAt)}
                      </span>
                      <TransactionStatusBadge status={payment.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            
            <div className="rounded-2xl border border-border/80 bg-card p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <BadgeCheck className="size-4 text-primary" /> Booking workflow
              </p>
              {booking.status === "pending" ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    This request is waiting for approval. Accept it to confirm the booking with the customer. Payment
                    stays locked until the event is marked Completed.
                  </p>
                  <Button
                    onClick={() => setAcceptOpen(true)}
                    className="h-10 rounded-full px-5 text-sm font-semibold"
                  >
                    <CheckCircle2 className="size-4" /> Accept booking request
                  </Button>
                </div>
              ) : nextStatus ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {booking.status === "confirmed" &&
                      "Everything is confirmed. When the team begins preparing the menu, move the booking into Preparation."}
                    {booking.status === "preparation" &&
                      "The kitchen is preparing the menu. Move the booking to In Progress when service starts."}
                    {booking.status === "in_progress" &&
                      "Once the event has been fully served, mark it Completed. This unlocks the customer's full payment — the final step in the workflow."}
                  </p>
                  <Button
                    onClick={() => setAdvanceOpen(true)}
                    className="h-10 rounded-full px-5 text-sm font-semibold"
                  >
                    <PlayCircle className="size-4" /> {nextCopy?.label ?? "Advance status"}
                  </Button>
                </div>
              ) : booking.status === "completed" ? (
                <p className="mt-3 rounded-xl bg-secondary/45 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  {booking.paymentStatus === "paid"
                    ? "The customer has paid for this booking."
                    : "Service completed. The customer can now pay the full amount from their dashboard."}
                </p>
              ) : (
                <p className="mt-3 rounded-xl bg-secondary/45 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  This booking is {booking.status}. No workflow actions are available.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Flag className="size-4 text-destructive" /> Admin review flag
                </p>
                {booking.flagged && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[0.65rem] font-semibold text-destructive">
                    Currently flagged
                  </span>
                )}
              </div>
              {booking.flagged ? (
                <div className="mt-3 space-y-3">
                  <p className="rounded-xl bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">
                    <span className="font-semibold">Reason:</span> {booking.flagReason || "No reason recorded."}
                  </p>
                  {booking.adminNote && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Admin note:</span> {booking.adminNote}
                    </p>
                  )}
                  <Button
                    variant="outline"
                    disabled={flagBusy}
                    onClick={() => handleFlag(false)}
                    className="h-10 rounded-full px-5 text-sm"
                  >
                    {flagBusy ? <Loader2 className="size-4 animate-spin" /> : <FlagOff className="size-4" />}
                    Remove flag
                  </Button>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Flag this booking if something looks unusual — a pricing dispute, repeated failed payments or an
                    off-platform arrangement. Flagging records your reason for the admin team.
                  </p>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      setFlagError(null);
                    }}
                    maxLength={300}
                    placeholder="Describe what needs review…"
                    aria-label="Reason for flagging this booking"
                    aria-invalid={Boolean(flagError)}
                    className={cn("input-base min-h-20 resize-y py-2.5 text-sm", flagError && "border-destructive")}
                  />
                  {flagError && (
                    <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-destructive">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {flagError}
                    </p>
                  )}
                  <Button
                    disabled={flagBusy}
                    onClick={() => handleFlag(true)}
                    className="h-10 rounded-full bg-destructive px-5 text-sm font-semibold text-white hover:bg-destructive/90"
                  >
                    {flagBusy ? <Loader2 className="size-4 animate-spin" /> : <Flag className="size-4" />}
                    Flag booking for review
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-secondary/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <p>
                Admins monitor the workflow; payment status is controlled only by the verified gateway callback. Booking
                totals are always computed by the server from the package price and guest count.
              </p>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      open={acceptOpen}
      onOpenChange={setAcceptOpen}
      title="Accept this booking request?"
      description={
        booking ? (
          <>
            Confirming availability for <strong>{formatDate(booking.eventDate)}</strong> with{" "}
            <strong>{booking.guestCount} guests</strong> at a total of{" "}
            <strong>{formatCurrency(booking.totalAmount)}</strong>. The customer and manager will be notified, and no
            payment is collected until after the event is completed.
          </>
        ) : undefined
      }
      confirmLabel="Yes, accept booking"
      onConfirm={handleAccept}
    />

    <ConfirmDialog
      open={advanceOpen}
      onOpenChange={setAdvanceOpen}
      title={nextCopy?.confirmTitle ?? "Update booking status?"}
      description={nextCopy?.confirmText}
      confirmLabel={nextCopy?.label ?? "Confirm"}
      destructive={nextStatus === "completed"}
      onConfirm={handleAdvance}
    />
    </>
  );
}

export function AdminBookingsClient() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [managerId, setManagerId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [viewId, setViewId] = useState<string | null>(null);

  const { data: managers } = useAsyncData(() => api.admin.managers.list(), []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, loading, error, reload, setData } = useAsyncData(
    () =>
      api.admin.bookings.list({
        search: search || undefined,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
        managerId: managerId || undefined,
        from: dateFrom || undefined,
        to: dateTo || undefined,
        flagged: flaggedOnly ? "true" : undefined,
        page,
        limit: PAGE_SIZE,
      }),
    [search, status, paymentStatus, managerId, dateFrom, dateTo, flaggedOnly, page],
  );

  const bookings = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const hasFilters = Boolean(search || status || paymentStatus || managerId || dateFrom || dateTo || flaggedOnly);

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPaymentStatus("");
    setManagerId("");
    setDateFrom("");
    setDateTo("");
    setFlaggedOnly(false);
    setPage(1);
  };

  const handleFlagChange = (updated: Booking) => {
    if (flaggedOnly && !updated.flagged) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.filter((item) => item.id !== updated.id),
              total: Math.max(0, prev.total - 1),
            }
          : prev,
      );
    } else {
      setData((prev) =>
        prev ? { ...prev, items: prev.items.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)) } : prev,
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Booking oversight
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Every booking, <span className="text-primary italic">end to end.</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Filter across the whole marketplace by manager, event date, status, payment state or review flags, then
              open any booking for a full audit view.
            </p>
          </div>
          <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1.4fr_0.8fr_0.8fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by customer, manager, package, code or venue…"
              aria-label="Search bookings"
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
          <select
            aria-label="Filter by booking status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="input-base h-11"
          >
            {STATUS_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by payment status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value);
              setPage(1);
            }}
            className="input-base h-11"
          >
            {PAYMENT_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.1fr_0.9fr_0.9fr]">
          <select
            aria-label="Filter by catering manager"
            value={managerId}
            onChange={(event) => {
              setManagerId(event.target.value);
              setPage(1);
            }}
            className="input-base h-11"
          >
            <option value="">All catering managers</option>
            {(managers ?? []).map((manager) => (
              <option key={manager.id} value={manager.id}>
                {manager.businessName || manager.name}
              </option>
            ))}
          </select>
          <div>
            <label htmlFor="admin-bookings-from" className="sr-only">
              Event date from
            </label>
            <input
              id="admin-bookings-from"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(1);
              }}
              aria-label="Event date from"
              className="input-base h-11"
            />
          </div>
          <div>
            <label htmlFor="admin-bookings-to" className="sr-only">
              Event date to
            </label>
            <input
              id="admin-bookings-to"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
              aria-label="Event date to"
              className="input-base h-11"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setFlaggedOnly((prev) => !prev);
              setPage(1);
            }}
            aria-pressed={flaggedOnly}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              flaggedOnly
                ? "bg-destructive text-white"
                : "border border-border bg-background text-foreground/75 hover:border-destructive/30 hover:text-destructive",
            )}
          >
            <Flag className="size-3.5" /> Flagged only
          </button>
          <div className="flex items-center gap-3">
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 rounded-full px-3.5 text-xs">
                <X className="size-3.5" /> Clear filters
              </Button>
            )}
            <p className="text-sm text-secondary-foreground">
              <span className="font-semibold text-foreground">
                {loading && !data ? "Loading…" : `${total} ${total === 1 ? "booking" : "bookings"}`}
              </span>
            </p>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={6} columns={4} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load bookings" message={error} onRetry={reload} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={hasFilters ? "No bookings match your filters" : "No bookings on the platform yet"}
          description={
            hasFilters
              ? "Try widening the manager, date, status or payment filters, or clearing your search."
              : "Customer booking requests across every catering manager will appear here."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters} className="h-10 rounded-full px-5">
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-[1.5rem] border border-border/80 bg-card">
            <div className="hidden grid-cols-[1.5fr_1fr_0.9fr_auto] gap-4 border-b border-border/70 bg-secondary/35 px-5 py-3 text-[0.64rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:grid">
              <span>Customer &amp; package</span>
              <span>Event</span>
              <span>Amount &amp; status</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className={cn("divide-y divide-border/70 transition-opacity", loading && "opacity-60")}>
              {bookings.map((booking) => (
                <li
                  key={booking.id}
                  className="grid gap-3 px-5 py-4 text-sm lg:grid-cols-[1.5fr_1fr_0.9fr_auto] lg:items-center lg:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar name={booking.customer?.name} image={booking.customer?.image} className="size-10 rounded-xl text-xs" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{booking.customer?.name ?? "Customer"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {booking.package?.name ?? "Catering package"}
                      </p>
                      <p className="truncate text-[0.68rem] text-muted-foreground">
                        {booking.manager?.businessName || booking.manager?.name || "Catering manager"}
                        {booking.bookingCode ? ` · #${booking.bookingCode}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    <p className="font-medium text-foreground">{formatDate(booking.eventDate)}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1">
                      <Users className="size-3.5" /> {booking.guestCount} guests
                    </p>
                    <p className="mt-0.5 truncate">{booking.location}</p>
                  </div>

                  <div>
                    <p className="font-heading text-lg leading-none font-semibold text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <BookingStatusBadge status={booking.status} />
                      <PaymentStatusBadge status={booking.paymentStatus} />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {booking.flagged && (
                      <span
                        title={booking.flagReason || "Flagged for review"}
                        className="inline-flex size-8 items-center justify-center rounded-full bg-destructive/10 text-destructive"
                      >
                        <AlertTriangle className="size-4" />
                      </span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setViewId(booking.id)}
                      className="h-9 rounded-full px-4 text-xs font-semibold"
                    >
                      View details
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} disabled={loading} />
        </>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl bg-secondary/45 px-4 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Mail className="size-3.5 text-primary" /> Customer &amp; manager contact details are inside each booking.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-primary" /> Use flags to escalate suspicious activity for review.
        </span>
      </div>

      <BookingDetailsDialog
        key={viewId ?? "closed"}
        bookingId={viewId}
        onClose={() => setViewId(null)}
        onBookingChange={handleFlagChange}
      />
    </div>
  );
}
