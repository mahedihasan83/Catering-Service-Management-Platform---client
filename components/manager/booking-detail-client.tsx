"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  Users,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { BookingProgress } from "@/components/dashboard/booking-progress";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
  TransactionStatusBadge,
} from "@/components/dashboard/status-badges";
import { ErrorState } from "@/components/dashboard/states";
import { SafeImage } from "@/components/site/safe-image";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, formatDate, getErrorMessage, NEXT_EVENT_STATUS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking, BookingStatus } from "@/types";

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

function InfoRow({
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

export function ManagerBookingDetailClient({ id }: { id: string }) {
  const { data: booking, loading, error, reload, setData } = useAsyncData(
    () => api.manager.bookings.get(id),
    [id],
  );

  const [note, setNote] = useState("");
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  if (loading && !booking) {
    return (
      <div className="space-y-5">
        <div className="h-5 w-40 animate-pulse rounded-full bg-muted/70" />
        <div className="h-44 animate-pulse rounded-[1.5rem] bg-muted/70" />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="h-96 animate-pulse rounded-[1.5rem] bg-muted/70" />
          <div className="h-96 animate-pulse rounded-[1.5rem] bg-muted/70" />
        </div>
      </div>
    );
  }

  if (error && !booking) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/manager/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Back to booking requests
        </Link>
        <ErrorState title="We couldn't open this booking" message={error} onRetry={reload} />
      </div>
    );
  }

  if (!booking) return null;

  const payments = booking.payments && booking.payments.length > 0 ? booking.payments : booking.payment ? [booking.payment] : [];
  const nextStatus = NEXT_EVENT_STATUS[booking.status];
  const nextCopy = nextStatus ? NEXT_ACTION_COPY[nextStatus] : null;
  const canAccept = booking.status === "pending";
  const canAdvance = Boolean(nextStatus);
  const customer = booking.customer;

  const applyBookingUpdate = (updated: Booking | null | undefined, fallbackStatus?: BookingStatus) => {
    setData((prev) => {
      if (!prev) return prev;
      if (!updated) return { ...prev, status: fallbackStatus ?? prev.status };
      return { ...prev, ...updated };
    });
  };

  const handleAccept = async () => {
    try {
      const updated = await api.manager.bookings.accept(booking.id, note.trim() || undefined);
      applyBookingUpdate(updated, "confirmed");
      setNote("");
      toast.success("Booking accepted", {
        description: "The customer has been notified and the event is now confirmed.",
      });
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  const handleReject = async () => {
    const reason = rejectReason.trim();
    if (reason.length < 5) {
      setRejectError("Please provide a short reason (at least 5 characters) so the customer understands.");
      return;
    }
    setRejecting(true);
    setRejectError(null);
    try {
      const updated = await api.manager.bookings.reject(booking.id, reason);
      applyBookingUpdate(updated, "rejected");
      toast.success("Request declined", { description: "The customer can now explore other packages." });
      setRejectOpen(false);
      setRejectReason("");
      reload();
    } catch (err) {
      const message = getErrorMessage(err);
      setRejectError(message);
      toast.error(message);
    } finally {
      setRejecting(false);
    }
  };

  const handleAdvance = async () => {
    if (!nextStatus) return;
    setAdvancing(true);
    try {
      const updated = await api.manager.bookings.updateProgress(booking.id, nextStatus);
      applyBookingUpdate(updated, nextStatus);
      toast.success(nextCopy?.success ?? "Booking updated");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    } finally {
      setAdvancing(false);
    }
  };

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/manager/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-primary"
      >
        <ArrowLeft className="size-4" /> Back to booking requests
      </Link>

      {/* Header */}
      <section className="overflow-hidden rounded-[1.6rem] border border-border/80 bg-card shadow-[0_22px_50px_-38px_rgba(24,45,35,0.55)]">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center">
          <div className="h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-secondary sm:h-36 sm:w-56">
            <SafeImage src={booking.package?.image} alt={booking.package?.name ?? "Catering package"} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <BookingStatusBadge status={booking.status} />
              <PaymentStatusBadge status={booking.paymentStatus} />
              {booking.flagged && (
                <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-1 text-[0.68rem] font-semibold text-destructive">
                  <AlertTriangle className="size-3" /> Flagged by admin
                </span>
              )}
            </div>
            <h2 className="mt-2.5 font-heading text-3xl leading-tight font-medium text-foreground">
              {booking.package?.name ?? "Catering package"}
            </h2>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {booking.bookingCode ? `Booking #${booking.bookingCode} · ` : ""}Requested on {formatDate(booking.createdAt)}
            </p>
            <div className="mt-4 grid gap-x-6 gap-y-2 text-sm text-foreground/80 sm:grid-cols-2 lg:grid-cols-3">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="size-4 text-gold" /> {formatDate(booking.eventDate)}
              </span>
              <span className="inline-flex items-center gap-2">
                <Users className="size-4 text-gold" /> {booking.guestCount} guests
              </span>
              <span className="inline-flex items-center gap-2">
                <UtensilsCrossed className="size-4 text-gold" /> {booking.eventType || "Event"}
              </span>
            </div>
          </div>
          <div className="shrink-0 rounded-2xl bg-secondary/45 px-5 py-4 lg:text-right">
            <p className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Booking total
            </p>
            <p className="mt-1 font-heading text-3xl leading-none font-semibold text-foreground">
              {formatCurrency(booking.totalAmount)}
            </p>
            <p className="mt-1.5 text-[0.7rem] text-muted-foreground">
              {formatCurrency(booking.pricePerPerson)} × {booking.guestCount} guests
            </p>
          </div>
        </div>

        <div className="border-t border-border/70 bg-background/50 px-5 py-6 sm:px-6">
          <p className="mb-4 text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Event progress
          </p>
          <BookingProgress status={booking.status} />
          {booking.rejectionReason && (
            <p className="mt-3 rounded-xl bg-destructive/5 px-4 py-3 text-sm text-destructive">
              <span className="font-semibold">Rejection reason:</span> {booking.rejectionReason}
            </p>
          )}
          {booking.cancelReason && (
            <p className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Cancellation reason:</span> {booking.cancelReason}
            </p>
          )}
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[1.18fr_0.82fr]">
        <div className="space-y-5">
          {/* Action panel */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Manager actions
            </p>

            {canAccept && (
              <>
                <h3 className="mt-1.5 font-heading text-2xl font-medium text-foreground">
                  Review this <span className="text-primary italic">booking request.</span>
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Check availability for {formatDate(booking.eventDate)} and the event requirements. Accepting confirms
                  the event — the customer still pays nothing until after the service is completed.
                </p>
                <div className="mt-4">
                  <label htmlFor="manager-note" className="mb-1.5 block text-sm font-medium text-foreground">
                    Note for the customer{" "}
                    <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <textarea
                    id="manager-note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={600}
                    placeholder="e.g. We've confirmed your date and noted the vegetarian menu request…"
                    className="input-base resize-y py-2.5"
                  />
                </div>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <Button
                    onClick={() => setAcceptOpen(true)}
                    className="h-12 flex-1 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
                  >
                    <CheckCircle2 className="size-4" /> Accept request
                  </Button>
                  <Button
                    onClick={() => {
                      setRejectError(null);
                      setRejectOpen(true);
                    }}
                    variant="outline"
                    className="h-12 flex-1 rounded-full border-destructive/30 text-sm font-semibold text-destructive hover:bg-destructive/5"
                  >
                    <XCircle className="size-4" /> Decline request
                  </Button>
                </div>
              </>
            )}

            {canAdvance && nextCopy && nextStatus && (
              <div className="mt-3">
                <h3 className="font-heading text-2xl font-medium text-foreground">
                  Move this event <span className="text-primary italic">forward.</span>
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {booking.status === "confirmed" &&
                    "Everything is confirmed. When your team begins preparing the menu, move the booking into Preparation."}
                  {booking.status === "preparation" &&
                    "The customer can see that preparation is underway. When service begins on event day, mark it In Progress."}
                  {booking.status === "in_progress" &&
                    "Once the event has been fully served, mark it Completed. This unlocks the customer's full payment — the final step in the workflow."}
                </p>
                <Button
                  onClick={() => setAdvanceOpen(true)}
                  className={cn(
                    "mt-5 h-12 w-full rounded-full text-sm font-semibold shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] sm:w-auto sm:px-7",
                    nextStatus === "completed"
                      ? "bg-gold text-sidebar-primary-foreground hover:bg-gold/90"
                      : "bg-primary text-primary-foreground hover:bg-primary/95",
                  )}
                >
                  {nextStatus === "completed" ? (
                    <BadgeCheck className="size-4" />
                  ) : (
                    <PlayCircle className="size-4" />
                  )}
                  {nextCopy.label}
                </Button>
              </div>
            )}

            {booking.status === "completed" && (
              <div className="mt-3">
                <div className="flex items-start gap-4">
                  <span
                    className={cn(
                      "flex size-12 shrink-0 items-center justify-center rounded-2xl",
                      booking.paymentStatus === "paid"
                        ? "bg-sidebar text-white"
                        : "bg-gold-soft text-gold-foreground",
                    )}
                  >
                    {booking.paymentStatus === "paid" ? (
                      <CheckCircle2 className="size-6" />
                    ) : (
                      <Clock className="size-6" />
                    )}
                  </span>
                  <div>
                    <h3 className="font-heading text-2xl font-medium text-foreground">
                      {booking.paymentStatus === "paid"
                        ? "Event completed and paid."
                        : "Event completed — awaiting customer payment."}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {booking.paymentStatus === "paid"
                        ? `The customer's payment of ${formatCurrency(booking.totalAmount)} was verified by the payment gateway.`
                        : `The full amount of ${formatCurrency(booking.totalAmount)} is now payable by the customer from their dashboard. A payment is marked Paid automatically once the gateway confirms it on our server.`}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border/80 bg-secondary/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" />
                  For security, managers cannot mark payments as paid or edit booking totals. Payment status is controlled
                  exclusively by the verified gateway callback.
                </div>
              </div>
            )}

            {(booking.status === "rejected" || booking.status === "cancelled") && (
              <div className="mt-3 flex items-start gap-3 rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
                <XCircle className="mt-0.5 size-5 shrink-0" />
                <p>
                  {booking.status === "rejected"
                    ? "You declined this request. No further action is needed."
                    : "The customer cancelled this request before it was confirmed. No further action is needed."}
                </p>
              </div>
            )}
          </section>

          {/* Event details */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <h3 className="font-heading text-xl font-medium text-foreground">Event details</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <InfoRow label="Event type" value={booking.eventType} icon={UtensilsCrossed} />
              <InfoRow label="Event date" value={formatDate(booking.eventDate)} icon={CalendarDays} />
              <InfoRow label="Guest count" value={`${booking.guestCount} guests`} icon={Users} />
              <InfoRow label="Customer phone" value={booking.contactPhone || customer?.phone} icon={Phone} />
              <div className="sm:col-span-2">
                <InfoRow label="Event location" value={booking.location} icon={MapPin} />
              </div>
              <div className="sm:col-span-2">
                <InfoRow
                  label="Special instructions from customer"
                  value={booking.specialInstructions || "No special instructions were provided."}
                />
              </div>
            </div>

            {booking.package?.menuItems && booking.package.menuItems.length > 0 && (
              <div className="mt-5 border-t border-border/70 pt-5">
                <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Booked menu ({booking.package.menuItems.length} items)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {booking.package.menuItems.map((item, index) => (
                    <span
                      key={item.id || `${item.name}-${index}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background px-3 py-1.5 text-xs font-medium text-foreground/80"
                    >
                      <span className="size-1.5 rounded-full bg-gold" /> {item.name}
                      <span className="text-[0.62rem] text-muted-foreground">· {item.category}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right column */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          {/* Customer card */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5">
            <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Customer</p>
            <div className="mt-3.5 flex items-center gap-3.5">
              <UserAvatar name={customer?.name} image={customer?.image} className="size-14 rounded-2xl text-base" />
              <div className="min-w-0">
                <p className="truncate font-heading text-lg leading-snug font-medium text-foreground">
                  {customer?.name ?? "Customer"}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">Customer since booking request</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-border/70 pt-4 text-sm">
              <a
                href={`tel:${booking.contactPhone || customer?.phone || ""}`}
                className="flex items-center gap-2.5 text-foreground/80 transition hover:text-primary"
              >
                <Phone className="size-4 text-gold" /> {booking.contactPhone || customer?.phone || "No phone provided"}
              </a>
              <a
                href={`mailto:${customer?.email ?? ""}`}
                className="flex items-center gap-2.5 break-all text-foreground/80 transition hover:text-primary"
              >
                <Mail className="size-4 shrink-0 text-gold" /> {customer?.email || "No email provided"}
              </a>
            </div>
          </section>

          {/* Payment summary */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Payment summary
              </p>
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Price per person</span>
                <span className="font-medium text-foreground">{formatCurrency(booking.pricePerPerson)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Guests</span>
                <span className="font-medium text-foreground">× {booking.guestCount}</span>
              </div>
              <div className="flex items-end justify-between border-t border-border/70 pt-3">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Total</span>
                <span className="font-heading text-2xl leading-none font-semibold text-foreground">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </div>
            </div>

            {payments.length > 0 && (
              <div className="mt-4 border-t border-border/70 pt-4">
                <p className="flex items-center gap-1.5 text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  <CreditCard className="size-3.5" /> Payment transactions
                </p>
                <ul className="mt-2.5 space-y-2">
                  {payments.map((payment) => (
                    <li key={payment.id} className="rounded-xl bg-secondary/35 px-3.5 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono break-all text-foreground/80">{payment.transactionId}</span>
                        <TransactionStatusBadge status={payment.status} />
                      </div>
                      <p className="mt-1 text-muted-foreground">
                        {formatCurrency(payment.amount)} · {formatDate(payment.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {booking.status !== "completed" && booking.paymentStatus !== "paid" && (
              <p className="mt-4 rounded-xl bg-secondary/45 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                Payment unlocks for the customer only after you mark the event as Completed.
              </p>
            )}
            <Button
              onClick={reload}
              variant="ghost"
              disabled={loading}
              className="mt-3 h-10 w-full rounded-full text-sm"
            >
              <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh booking
            </Button>
          </section>
        </aside>
      </div>

      {/* Accept confirm */}
      <ConfirmDialog
        open={acceptOpen}
        onOpenChange={setAcceptOpen}
        title="Accept this booking request?"
        description={
          <>
            You&apos;re confirming availability for <strong>{formatDate(booking.eventDate)}</strong> with{" "}
            <strong>{booking.guestCount} guests</strong> at a total of{" "}
            <strong>{formatCurrency(booking.totalAmount)}</strong>. The customer will be notified and no payment is
            collected until after the event.
          </>
        }
        confirmLabel="Yes, accept booking"
        onConfirm={handleAccept}
      />

      {/* Advance confirm */}
      <ConfirmDialog
        open={advanceOpen}
        onOpenChange={setAdvanceOpen}
        title={nextCopy?.confirmTitle ?? "Update booking status?"}
        description={nextCopy?.confirmText}
        confirmLabel={nextCopy?.label ?? "Confirm"}
        destructive={nextStatus === "completed"}
        onConfirm={handleAdvance}
      />

      {/* Reject dialog */}
      <Dialog
        open={rejectOpen}
        onOpenChange={(open) => {
          if (rejecting) return;
          setRejectOpen(open);
          if (!open) setRejectError(null);
        }}
      >
        <DialogContent className="rounded-[1.5rem] p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl font-medium">Decline this request</DialogTitle>
            <DialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Let the customer know why this booking can&apos;t be accommodated. They&apos;ll see your reason on their
              booking page and can request another date or package.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2">
            <label htmlFor="reject-reason" className="mb-1.5 block text-sm font-medium text-foreground">
              Reason for declining <span className="text-destructive">*</span>
            </label>
            <textarea
              id="reject-reason"
              rows={4}
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                setRejectError(null);
              }}
              maxLength={300}
              placeholder="e.g. We're already fully booked on this date. Happy to cater on 18 January instead."
              aria-invalid={Boolean(rejectError)}
              className={cn("input-base min-h-28 resize-y py-2.5", rejectError && "border-destructive")}
            />
            {rejectError && (
              <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-destructive">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {rejectError}
              </p>
            )}
          </div>
          <DialogFooter className="mt-2 rounded-none border-t-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              disabled={rejecting}
              onClick={() => setRejectOpen(false)}
              className="h-11 rounded-full px-5"
            >
              Keep request
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={rejecting}
              onClick={handleReject}
              className="h-11 rounded-full px-5"
            >
              {rejecting ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
              Decline request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
