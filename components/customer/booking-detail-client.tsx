"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Star,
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
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getErrorMessage,
  PAYMENT_STATUS_LABELS,
} from "@/lib/format";
import { downloadQuotationPdf } from "@/lib/pdf";
import { cn } from "@/lib/utils";
import type { Booking, Transaction } from "@/types";

function Detail({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="rounded-2xl bg-secondary/35 px-4 py-3">
      <p className="flex items-center gap-1.5 text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {Icon && <Icon className="size-3.5 text-gold" />} {label}
      </p>
      <div className="mt-1 text-sm font-medium break-words text-foreground">{value || "—"}</div>
    </div>
  );
}

function ReviewForm({ bookingId, onSubmitted }: { bookingId: string; onSubmitted: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (rating < 1) {
      setError("Please select a star rating.");
      return;
    }
    if (comment.trim().length < 5) {
      setError("Please share a few words about the service (at least 5 characters).");
      return;
    }
    setSubmitting(true);
    try {
      await api.customer.review({ bookingId, rating, comment: comment.trim() });
      toast.success("Thank you for your review!", {
        description: "It will help other hosts choose confidently.",
      });
      setDone(true);
      onSubmitted();
    } catch (err) {
      setError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-[#14532d]/20 bg-[#dff1e6] px-4 py-4 text-sm text-[#14532d]">
        <CheckCircle2 className="size-5 shrink-0" />
        <p>Your review has been submitted. Thank you for sharing your experience!</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">Your rating</p>
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(star)}
              className="rounded-lg p-1 transition hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
            >
              <Star
                className={cn(
                  "size-7 transition",
                  star <= (hover || rating) ? "fill-gold text-gold" : "text-border",
                )}
              />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="review-comment" className="mb-1.5 block text-sm font-medium text-foreground">
          Your review
        </label>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={600}
          placeholder="How was the food, the presentation and the service on the day?"
          className="input-base resize-y py-2.5"
        />
        <p className="mt-1 text-right text-[0.7rem] text-muted-foreground">{comment.length}/600</p>
      </div>
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-destructive">
          <AlertTriangle className="size-3.5" /> {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={submitting}
        className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Submitting…
          </>
        ) : (
          "Submit review"
        )}
      </Button>
    </form>
  );
}

export function CustomerBookingDetailClient({ id }: { id: string }) {
  const { data: booking, loading, error, reload, setData } = useAsyncData(
    () => api.customer.booking(id),
    [id],
  );
  const [cancelOpen, setCancelOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [reviewGiven, setReviewGiven] = useState(false);

  const payments = useMemo<Transaction[]>(() => {
    if (!booking) return [];
    if (booking.payments && booking.payments.length > 0) return booking.payments;
    return booking.payment ? [booking.payment] : [];
  }, [booking]);

  // If a payment was just completed on the gateway and the customer comes back,
  // refresh once when the tab regains focus.
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") reload();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [reload]);

  if (loading && !booking) {
    return (
      <div className="space-y-5">
        <div className="h-36 animate-pulse rounded-[1.5rem] bg-muted/70" />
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
          href="/dashboard/customer/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Back to my bookings
        </Link>
        <ErrorState title="We couldn't open this booking" message={error} onRetry={reload} />
      </div>
    );
  }

  if (!booking) return null;

  const isPending = booking.status === "pending";
  const isCompleted = booking.status === "completed";
  const isPaid = booking.paymentStatus === "paid";
  const canPay =
    isCompleted && !isPaid && (booking.paymentStatus === "unpaid" || booking.paymentStatus === "failed");
  const paymentPending = booking.paymentStatus === "pending";
  const canDownloadQuotation = ["confirmed", "preparation", "in_progress", "completed"].includes(booking.status);

  const handleCancel = async () => {
    try {
      const updated = await api.customer.cancelBooking(booking.id);
      setData((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              status: updated?.status ?? "cancelled",
            }
          : prev,
      );
      toast.success("Booking request cancelled", {
        description: "No payment is due for a cancelled request.",
      });
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  const handlePay = async () => {
    if (!canPay || paying) return;
    setPaying(true);
    try {
      const result = await api.payments.initiate(booking.id);
      const gatewayUrl = result.gatewayUrl ?? result.url;
      if (!gatewayUrl) {
        toast.error("The payment gateway did not return a checkout link. Please try again in a moment.");
        setPaying(false);
        return;
      }
      toast.loading("Redirecting to the secure payment gateway…", { id: "payment-redirect" });
      window.location.href = gatewayUrl;
    } catch (err) {
      toast.error(getErrorMessage(err));
      setPaying(false);
    }
  };

  const handleDownloadPdf = () => {
    try {
      downloadQuotationPdf(booking);
      toast.success("Quotation PDF downloaded");
    } catch {
      toast.error("We couldn't generate the PDF. Please try again.");
    }
  };

  const manager = booking.manager;

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/customer/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-primary"
      >
        <ArrowLeft className="size-4" /> Back to my bookings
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
                  <AlertTriangle className="size-3" /> Flagged for review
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
              <span className="inline-flex items-center gap-2 truncate">
                <UtensilsCrossed className="size-4 text-gold" /> {booking.eventType || "Event"}
              </span>
            </div>
          </div>
          <div className="shrink-0 rounded-2xl bg-secondary/45 px-5 py-4 text-left lg:text-right">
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

        {/* Progress */}
        <div className="border-t border-border/70 bg-background/50 px-5 py-6 sm:px-6">
          <p className="mb-4 text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Booking progress
          </p>
          <BookingProgress status={booking.status} />
          {booking.status === "rejected" && booking.rejectionReason && (
            <p className="mt-3 rounded-xl bg-destructive/5 px-4 py-3 text-sm text-destructive">
              <span className="font-semibold">Manager&apos;s note:</span> {booking.rejectionReason}
            </p>
          )}
          {booking.status === "cancelled" && booking.cancelReason && (
            <p className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Cancellation reason:</span> {booking.cancelReason}
            </p>
          )}
          {booking.managerNote && (
            <p className="mt-3 rounded-xl bg-secondary/60 px-4 py-3 text-sm text-foreground/80">
              <span className="font-semibold text-foreground">Message from the manager:</span> {booking.managerNote}
            </p>
          )}
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[1.18fr_0.82fr]">
        {/* Left column */}
        <div className="space-y-5">
          {/* Payment action */}
          {isCompleted && (
            <section
              className={cn(
                "overflow-hidden rounded-[1.5rem] border p-5 sm:p-6",
                isPaid
                  ? "border-[#14532d]/20 bg-[#eef8f1]"
                  : "border-gold/40 bg-gradient-to-br from-gold-soft/70 to-card",
              )}
            >
              {isPaid ? (
                <div className="flex items-start gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#14532d] text-white">
                    <BadgeCheck className="size-6" />
                  </span>
                  <div>
                    <h3 className="font-heading text-2xl font-medium text-[#14532d]">Payment complete</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#14532d]/80">
                      Thank you! Your payment of{" "}
                      <span className="font-semibold">{formatCurrency(booking.totalAmount)}</span> has been received and
                      verified. A receipt is recorded in your payment history.
                    </p>
                    {booking.payment?.transactionId && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 font-mono text-[0.7rem] text-[#14532d]">
                        <ReceiptText className="size-3.5" /> Transaction {booking.payment.transactionId}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                      <ShieldCheck className="size-6" />
                    </span>
                    <div>
                      <p className="eyebrow">Event served · Payment unlocked</p>
                      <h3 className="mt-1 font-heading text-2xl leading-tight font-medium text-foreground">
                        {paymentPending ? "Payment is being processed" : "Your event is complete — settle the full amount."}
                      </h3>
                      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                        {paymentPending
                          ? "We're waiting for confirmation from the payment gateway. If you closed the payment page, wait a moment and refresh this page."
                          : booking.paymentStatus === "failed"
                            ? "Your last payment attempt did not go through and no money was taken. You can safely try again."
                            : "Pay the full booking total securely through our payment gateway. No advance or partial payment is needed."}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                      Amount due
                    </p>
                    <p className="mt-1 font-heading text-3xl leading-none font-semibold text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </p>
                    <Button
                      onClick={handlePay}
                      disabled={!canPay || paying}
                      className="mt-3 h-12 w-full rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95 disabled:opacity-60 sm:w-auto"
                    >
                      {paying ? (
                        <>
                          <Loader2 className="size-4 animate-spin" /> Preparing checkout…
                        </>
                      ) : paymentPending ? (
                        <>
                          <Clock className="size-4" /> Awaiting gateway
                        </>
                      ) : (
                        <>
                          <CreditCard className="size-4" /> Pay Now · {formatCurrency(booking.totalAmount)}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Event + booking details */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <h3 className="font-heading text-xl font-medium text-foreground">Event &amp; booking details</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Detail label="Event type" value={booking.eventType} icon={UtensilsCrossed} />
              <Detail label="Event date" value={formatDate(booking.eventDate)} icon={CalendarDays} />
              <Detail label="Guest count" value={`${booking.guestCount} guests`} icon={Users} />
              <Detail label="Contact phone" value={booking.contactPhone || booking.customer?.phone} icon={Phone} />
              <div className="sm:col-span-2">
                <Detail label="Event location" value={booking.location} icon={MapPin} />
              </div>
              <div className="sm:col-span-2">
                <Detail
                  label="Special instructions"
                  value={booking.specialInstructions || "No special instructions were provided."}
                />
              </div>
            </div>

            {booking.package?.menuItems && booking.package.menuItems.length > 0 && (
              <div className="mt-5 border-t border-border/70 pt-5">
                <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Included menu ({booking.package.menuItems.length} items)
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

          {/* Payment breakdown */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Transparent pricing
                </p>
                <h3 className="mt-1 font-heading text-xl font-medium text-foreground">Price breakdown</h3>
              </div>
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Package price per person</span>
                <span className="font-medium text-foreground">{formatCurrency(booking.pricePerPerson)}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Number of guests</span>
                <span className="font-medium text-foreground">× {booking.guestCount}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Advance paid</span>
                <span className="font-medium text-foreground">{formatCurrency(0)}</span>
              </div>
              <div className="mt-3 flex items-end justify-between border-t border-border/80 pt-4">
                <div>
                  <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    Total booking amount
                  </p>
                  <p className="mt-1 font-heading text-3xl leading-none font-semibold text-foreground">
                    {formatCurrency(booking.totalAmount)}
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-[0.68rem] font-semibold text-secondary-foreground">
                  {PAYMENT_STATUS_LABELS[booking.paymentStatus] ?? booking.paymentStatus}
                </span>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Totals are fixed and calculated by the CaterPro server from the package price and your guest count — no
              negotiation or partial payments.
            </p>

            {payments.length > 0 && (
              <div className="mt-5 border-t border-border/70 pt-4">
                <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Payment attempts
                </p>
                <ul className="mt-2.5 space-y-2">
                  {payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/35 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-mono text-foreground/80">{payment.transactionId}</span>
                      <span className="text-muted-foreground">
                        {formatCurrency(payment.amount)} · {formatDate(payment.createdAt)}
                      </span>
                      <TransactionStatusBadge status={payment.status} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Review */}
          {isCompleted && (
            <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-[#7a4d08]">
                  <Star className="size-5" />
                </span>
                <div>
                  <h3 className="font-heading text-xl font-medium text-foreground">How was your experience?</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {isPaid
                      ? "Your event is complete and paid — share a review to help other hosts."
                      : "Reviews unlock once your payment is complete."}
                  </p>
                </div>
              </div>
              <div className="mt-5">
                {isPaid ? (
                  <ReviewForm bookingId={booking.id} onSubmitted={() => setReviewGiven(true)} />
                ) : (
                  <p className="rounded-2xl bg-secondary/45 px-4 py-3.5 text-sm text-muted-foreground">
                    Complete your payment above to leave a verified review for this event.
                  </p>
                )}
                {reviewGiven && <span className="sr-only">Review submitted</span>}
              </div>
            </section>
          )}
        </div>

        {/* Right column */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          {/* Actions */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5">
            <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Available actions
            </p>
            <div className="mt-3.5 space-y-2.5">
              {canDownloadQuotation && (
                <Button
                  onClick={handleDownloadPdf}
                  variant="outline"
                  className="h-11 w-full justify-start rounded-full px-5 text-sm font-semibold"
                >
                  <Download className="size-4" /> Download quotation PDF
                </Button>
              )}
              {isPending && (
                <Button
                  onClick={() => setCancelOpen(true)}
                  variant="outline"
                  className="h-11 w-full justify-start rounded-full border-destructive/30 px-5 text-sm font-semibold text-destructive hover:bg-destructive/5"
                >
                  <XCircle className="size-4" /> Cancel booking request
                </Button>
              )}
              <Button
                onClick={reload}
                variant="ghost"
                disabled={loading}
                className="h-11 w-full justify-start rounded-full px-5 text-sm font-medium"
              >
                <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh status
              </Button>
            </div>
            {!isPending && !canDownloadQuotation && booking.status !== "pending" && (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {booking.status === "rejected"
                  ? "This request was rejected, so no further actions are available."
                  : "This booking was cancelled, so no further actions are available."}
              </p>
            )}
            {!isPending && booking.status === "confirmed" && (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Need to change something? Contact your catering manager directly using the details alongside.
              </p>
            )}
          </section>

          {/* Manager card */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5">
            <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Your catering manager
            </p>
            <div className="mt-3.5 flex items-center gap-3.5">
              {manager?.businessImage ? (
                <span className="size-14 shrink-0 overflow-hidden rounded-2xl bg-secondary ring-1 ring-border">
                  <SafeImage src={manager.businessImage} alt={manager.businessName ?? manager.name} />
                </span>
              ) : (
                <UserAvatar
                  name={manager?.businessName || manager?.name || "Catering Manager"}
                  className="size-14 rounded-2xl text-base"
                />
              )}
              <div className="min-w-0">
                <p className="font-heading text-lg leading-snug font-medium text-foreground">
                  {manager?.businessName || manager?.name || "Catering Manager"}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <BadgeCheck className="size-3.5 text-primary" /> Verified partner
                </p>
              </div>
            </div>
            {manager?.businessDescription && (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{manager.businessDescription}</p>
            )}
            <div className="mt-4 space-y-2 border-t border-border/70 pt-4 text-sm">
              {manager?.contactNumber && (
                <a href={`tel:${manager.contactNumber}`} className="flex items-center gap-2.5 text-foreground/80 hover:text-primary">
                  <Phone className="size-4 text-gold" /> {manager.contactNumber}
                </a>
              )}
              {manager?.businessAddress && (
                <p className="flex items-start gap-2.5 text-foreground/80">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-gold" /> {manager.businessAddress}
                </p>
              )}
              {manager?.email && (
                <a href={`mailto:${manager.email}`} className="flex items-center gap-2.5 text-foreground/80 hover:text-primary">
                  <Mail className="size-4 text-gold" /> {manager.email}
                </a>
              )}
              {!manager?.contactNumber && !manager?.businessAddress && !manager?.email && (
                <p className="text-xs text-muted-foreground">
                  Contact details will appear once the manager accepts your request.
                </p>
              )}
            </div>
          </section>

          {/* Timeline */}
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5">
            <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Activity
            </p>
            <ul className="mt-3.5 space-y-3 text-xs">
              {booking.timeline && booking.timeline.length > 0 ? (
                booking.timeline.map((entry, index) => (
                  <li key={index} className="flex gap-3">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-gold" />
                    <div>
                      <p className="font-semibold text-foreground capitalize">{entry.status.replace(/_/g, " ")}</p>
                      <p className="mt-0.5 text-muted-foreground">{formatDateTime(entry.at)}</p>
                      {entry.note && <p className="mt-0.5 text-muted-foreground">{entry.note}</p>}
                    </div>
                  </li>
                ))
              ) : (
                <li className="flex items-start gap-2.5 text-muted-foreground">
                  <FileText className="mt-0.5 size-3.5 shrink-0 text-gold" />
                  Request submitted on {formatDate(booking.createdAt)}. Updates will appear here as your booking moves
                  forward.
                </li>
              )}
            </ul>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this booking request?"
        description="Your request will be withdrawn and the catering manager will be notified. This can't be undone — you'd need to submit a new request."
        confirmLabel="Cancel request"
        cancelLabel="Keep booking"
        destructive
        onConfirm={handleCancel}
      />
    </div>
  );
}
