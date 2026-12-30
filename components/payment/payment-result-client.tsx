"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatCurrency, getErrorMessage } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types";

export type PaymentResultKind = "success" | "failed" | "cancel";

type Phase = "verifying" | "paid" | "pending" | "failed" | "unconfirmed" | "error";

interface Verification {
  phase: Phase;
  booking: Booking | null;
  message: string | null;
  error: string | null;
}

const COPY: Record<PaymentResultKind, { eyebrow: string; title: string; subtitle: string }> = {
  success: {
    eyebrow: "Secure checkout · Result",
    title: "Confirming your payment",
    subtitle: "Please wait while we verify this transaction directly with the payment gateway.",
  },
  failed: {
    eyebrow: "Payment unsuccessful",
    title: "Your payment could not be completed",
    subtitle:
      "No money has been taken from your account for this attempt. Your booking is still safe — you can try paying again from your booking page.",
  },
  cancel: {
    eyebrow: "Checkout cancelled",
    title: "Payment cancelled before completion",
    subtitle:
      "You closed the payment page before paying, so nothing was charged. Your completed event is still waiting for payment whenever you're ready.",
  },
};

export function PaymentResultClient({ kind }: { kind: PaymentResultKind }) {
  return <PaymentResultContent kind={kind} />;
}

function PaymentResultContent({ kind }: { kind: PaymentResultKind }) {
  const searchParams = useSearchParams();
  const [attempt, setAttempt] = useState(0);
  const paidToastShown = useRef(false);

  const params = useMemo(() => {
    const out: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }, [searchParams]);

  const bookingId = params.bookingId || params.booking_id || params.booking || "";
  const transactionId = params.transactionId || params.transaction_id || params.tran_id || params.transaction || "";

  const [verification, setVerification] = useState<Verification>({
    phase: "verifying",
    booking: null,
    message: null,
    error: null,
  });

  const verify = useCallback(async () => {
    setVerification((prev) => ({ ...prev, phase: "verifying", error: null }));
    try {
      const result = await api.payments.verify({
        bookingId: bookingId || undefined,
        transactionId: transactionId || undefined,
        params,
      });
      const status = (result.status ?? "").toLowerCase();
      const booking = result.booking ?? null;
      const paid =
        booking?.paymentStatus === "paid" ||
        ["paid", "success", "successful", "verified", "completed", "captured"].includes(status);

      if (paid) {
        setVerification({ phase: "paid", booking, message: result.message ?? null, error: null });
        if (!paidToastShown.current) {
          paidToastShown.current = true;
          toast.success("Payment verified successfully", {
            description: "Your receipt is available in your payment history.",
          });
        }
        return;
      }

      if (["pending", "processing", "initiated", "awaiting_payment"].includes(status) || booking?.paymentStatus === "pending") {
        setVerification({ phase: "pending", booking, message: result.message ?? null, error: null });
        return;
      }

      if (["failed", "failure", "declined", "error"].includes(status) || booking?.paymentStatus === "failed") {
        setVerification({ phase: "failed", booking, message: result.message ?? null, error: null });
        return;
      }

      setVerification({ phase: "unconfirmed", booking, message: result.message ?? null, error: null });
    } catch (err) {
      setVerification({ phase: "error", booking: null, message: null, error: getErrorMessage(err) });
    }
  }, [bookingId, transactionId, params]);

  useEffect(() => {
    void verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const bookingLink = bookingId ? `/dashboard/customer/bookings/${bookingId}` : "/dashboard/customer/bookings";
  const bookingsLink = "/dashboard/customer/bookings";
  const exploreLink = "/dashboard/customer/packages";
  const booking = verification.booking;
  const copy = COPY[kind];

  // If verification reveals the payment actually succeeded, celebrate regardless of the landing page.
  const effectiveKind: PaymentResultKind = verification.phase === "paid" ? "success" : kind;

  if (verification.phase === "verifying") {
    return (
      <div className="container-x py-16 sm:py-24">
        <div className="mx-auto max-w-2xl rounded-[1.75rem] border border-border/80 bg-card px-6 py-14 text-center shadow-[0_30px_60px_-46px_rgba(24,45,35,0.55)] sm:px-10">
          <span className="relative mx-auto flex size-20 items-center justify-center rounded-full bg-secondary text-primary">
            <span className="absolute inset-0 animate-ping rounded-full bg-primary/10" aria-hidden="true" />
            <Loader2 className="relative size-8 animate-spin" />
          </span>
          <p className="eyebrow mt-7 justify-center text-primary">
            <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> {copy.eyebrow}
          </p>
          <h1 className="mt-3 font-heading text-3xl leading-tight font-medium text-foreground sm:text-4xl">
            {copy.title}
          </h1>
          <p role="status" aria-live="polite" className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Please don&apos;t close this page — we&apos;re confirming the transaction with the payment gateway. This
            usually takes only a few seconds.
          </p>
          <div className="mx-auto mt-7 flex max-w-sm flex-col gap-2.5">
            <div className="h-2.5 w-full animate-pulse rounded-full bg-muted" />
            <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  // ── Paid (success) ─────────────────────────────────────────────────────────
  if (effectiveKind === "success" && (verification.phase === "paid" || kind === "success")) {
    if (verification.phase === "paid") {
      return (
        <div className="container-x py-16 sm:py-24">
          <div className="mx-auto max-w-2xl overflow-hidden rounded-[1.75rem] border border-success/25 bg-card shadow-[0_30px_60px_-46px_rgba(24,45,35,0.55)]">
            <div className="relative overflow-hidden bg-sidebar px-6 py-10 text-center text-white sm:px-10">
              <div className="paper-grain pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
              <div className="pointer-events-none absolute -top-16 -right-10 size-52 rounded-full bg-gold/25 blur-2xl" aria-hidden="true" />
              <span className="relative mx-auto flex size-20 items-center justify-center rounded-full bg-white/12 ring-1 ring-white/25">
                <CheckCircle2 className="size-10 text-gold" />
              </span>
              <p className="relative mt-6 text-[0.66rem] font-semibold tracking-[0.18em] text-gold uppercase">
                Payment verified by gateway
              </p>
              <h1 className="relative mt-2 font-heading text-3xl leading-tight font-medium sm:text-4xl">
                Payment <span className="text-gold italic">successful.</span>
              </h1>
              <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/75">
                Thank you! Your payment has been received and recorded. A receipt is available in your payment history.
              </p>
            </div>

            <div className="px-6 py-8 sm:px-10">
              <dl className="grid gap-3 sm:grid-cols-2">
                {booking?.package?.name && (
                  <div className="rounded-2xl bg-secondary/40 px-4 py-3 sm:col-span-2">
                    <dt className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                      Package
                    </dt>
                    <dd className="mt-1 font-heading text-xl font-medium text-foreground">
                      {booking.package.name}
                    </dd>
                  </div>
                )}
                {booking?.totalAmount !== undefined && (
                  <div className="rounded-2xl bg-secondary/40 px-4 py-3">
                    <dt className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                      Amount paid
                    </dt>
                    <dd className="mt-1 font-heading text-2xl leading-none font-semibold text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </dd>
                  </div>
                )}
                <div className="rounded-2xl bg-secondary/40 px-4 py-3">
                  <dt className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    Status
                  </dt>
                  <dd className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">
                    <ShieldCheck className="size-3.5" /> Paid in full
                  </dd>
                </div>
                {(transactionId || booking?.payment?.transactionId) && (
                  <div className="rounded-2xl bg-secondary/40 px-4 py-3 sm:col-span-2">
                    <dt className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                      Transaction reference
                    </dt>
                    <dd className="mt-1 font-mono text-xs font-semibold break-all text-foreground">
                      {transactionId || booking?.payment?.transactionId}
                    </dd>
                  </div>
                )}
              </dl>

              {verification.message && (
                <p className="mt-4 rounded-2xl bg-secondary/35 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                  {verification.message}
                </p>
              )}

              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                <Button
                  render={<Link href={bookingLink} />}
                  className="h-12 flex-1 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
                >
                  <CalendarCheck className="size-4" /> View booking details
                </Button>
                <Button
                  render={<Link href={bookingsLink} />}
                  variant="outline"
                  className="h-12 flex-1 rounded-full px-5 text-sm font-semibold"
                >
                  My bookings <ArrowRight className="size-4" />
                </Button>
              </div>
              <p className="mt-4 text-center text-xs text-muted-foreground">
                You can leave a verified review for this event from your booking page.
              </p>
            </div>
          </div>
        </div>
      );
    }
  }

  // ── Verification errored ───────────────────────────────────────────────────
  if (verification.phase === "error") {
    return (
      <div className="container-x py-16 sm:py-24">
        <div className="mx-auto max-w-2xl rounded-[1.75rem] border border-destructive/25 bg-card px-6 py-12 text-center shadow-[0_30px_60px_-46px_rgba(24,45,35,0.45)] sm:px-10">
          <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="size-9" />
          </span>
          <p className="eyebrow mt-6 justify-center text-destructive">
            <span className="inline-block h-px w-6 bg-destructive/60" aria-hidden="true" /> Verification interrupted
          </p>
          <h1 className="mt-3 font-heading text-3xl leading-tight font-medium text-foreground">
            We couldn&apos;t confirm your payment right now
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            {verification.error ||
              "The verification request didn't reach our server. If money left your account, don't worry — the gateway callback will still update your booking."}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button
              onClick={() => setAttempt((count) => count + 1)}
              className="h-12 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
            >
              <RefreshCw className="size-4" /> Check payment status again
            </Button>
            <Button render={<Link href={bookingLink} />} variant="outline" className="h-12 rounded-full px-6 text-sm font-semibold">
              Open booking <ArrowRight className="size-4" />
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Your booking page always shows the latest verified payment status.
          </p>
        </div>
      </div>
    );
  }

  // ── Failed or pending (real verification outcome) ─────────────────────────
  if (effectiveKind === "failed" || verification.phase === "failed") {
    return (
      <ResultShell
        tone="danger"
        icon={XCircle}
        eyebrow="Payment failed"
        title="Your payment didn't go through"
        description={
          verification.message ||
          "The payment gateway declined or could not complete this transaction. No money has been taken. You can safely try again from your booking page — the full amount is still due for this completed event."
        }
        booking={booking}
        transactionId={transactionId}
        primary={{ href: bookingLink, label: "Try paying again", icon: CreditCard }}
        secondary={{ href: bookingsLink, label: "Back to my bookings", icon: CalendarCheck }}
        onRetry={verify}
        footnote="If you see a pending charge from your bank, it is usually reversed automatically within a few business days. You can refresh the booking page to see the latest payment status."
      />
    );
  }

  if (verification.phase === "pending" || (kind === "success" && verification.phase === "unconfirmed" && !booking)) {
    return (
      <ResultShell
        tone="gold"
        icon={Clock}
        eyebrow="Payment processing"
        title="We're still waiting for the gateway"
        description={
          verification.message ||
          "The payment has been initiated but the gateway hasn't confirmed it yet. If you completed checkout, the confirmation normally arrives within a few moments — check your booking page to see the latest status."
        }
        booking={booking}
        transactionId={transactionId}
        primary={{ href: bookingLink, label: "Check my booking", icon: CalendarCheck }}
        secondary={{ href: bookingsLink, label: "My bookings", icon: ArrowRight }}
        onRetry={verify}
        footnote="No action is needed if you already paid — never pay twice from a different page. Your booking page shows whether payment is verified."
      />
    );
  }

  // ── Cancel ────────────────────────────────────────────────────────────────
  if (effectiveKind === "cancel") {
    return (
      <ResultShell
        tone="neutral"
        icon={HelpCircle}
        eyebrow="Checkout cancelled"
        title="Payment cancelled — nothing was charged"
        description={
          verification.phase === "unconfirmed" && verification.message
            ? verification.message
            : "You closed the payment page before completing checkout. Your booking is unchanged and the full amount simply stays due until you pay."
        }
        booking={booking}
        transactionId={transactionId}
        primary={{ href: bookingLink, label: "Return to booking", icon: CalendarCheck }}
        secondary={{ href: exploreLink, label: "Explore packages", icon: ArrowRight }}
        onRetry={verify}
        footnote="Payment is only ever taken in full, after the event is completed. There is no advance or partial payment."
      />
    );
  }

  // ── Unconfirmed / no booking found ────────────────────────────────────────
  return (
    <ResultShell
      tone="gold"
      icon={Clock}
      eyebrow="Payment status not finalised"
      title="We couldn't match this payment to a booking yet"
      description={
        verification.message ||
        "The gateway hasn't reported a final result for this reference. If you completed payment, it may take a moment to sync. Open your booking to see the latest verified status."
      }
      booking={booking}
      transactionId={transactionId}
      primary={{ href: bookingLink, label: "Open my booking", icon: CalendarCheck }}
      secondary={{ href: bookingsLink, label: "View all bookings", icon: ArrowRight }}
      onRetry={verify}
      footnote="No payment is ever marked as paid without explicit server-side verification from the payment gateway."
    />
  );
}

function ResultShell({
  tone,
  icon: Icon,
  eyebrow,
  title,
  description,
  booking,
  transactionId,
  primary,
  secondary,
  onRetry,
  footnote,
}: {
  tone: "danger" | "gold" | "neutral";
  icon: React.ComponentType<{ className?: string }>;
  eyebrow: string;
  title: string;
  description: string;
  booking: Booking | null;
  transactionId: string;
  primary: { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
  secondary: { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
  onRetry?: () => void;
  footnote?: string;
}) {
  const toneStyles = {
    danger: {
      badge: "bg-destructive/10 text-destructive",
      eyebrow: "text-destructive",
      bar: "bg-destructive/50",
      panel: "border-destructive/25",
    },
    gold: {
      badge: "bg-gold-soft text-gold-foreground",
      eyebrow: "text-gold-foreground",
      bar: "bg-gold",
      panel: "border-gold/35",
    },
    neutral: {
      badge: "bg-secondary text-primary",
      eyebrow: "text-primary",
      bar: "bg-primary/40",
      panel: "border-border/80",
    },
  }[tone];
  const PrimaryIcon = primary.icon;
  const SecondaryIcon = secondary.icon;

  return (
    <div className="container-x py-16 sm:py-24">
      <div
        className={cn(
          "mx-auto max-w-2xl rounded-[1.75rem] border bg-card px-6 py-12 text-center shadow-[0_30px_60px_-46px_rgba(24,45,35,0.45)] sm:px-10",
          toneStyles.panel,
        )}
      >
        <span className={cn("mx-auto flex size-20 items-center justify-center rounded-full", toneStyles.badge)}>
          <Icon className="size-9" />
        </span>
        <p className={cn("eyebrow mt-6 justify-center", toneStyles.eyebrow)}>
          <span className={cn("inline-block h-px w-6", toneStyles.bar)} aria-hidden="true" /> {eyebrow}
        </p>
        <h1 className="mt-3 font-heading text-3xl leading-tight font-medium text-foreground sm:text-4xl">{title}</h1>
        <p role="status" className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        {(booking?.package?.name || booking?.totalAmount !== undefined || transactionId) && (
          <dl className="mx-auto mt-7 grid max-w-lg gap-3 text-left sm:grid-cols-2">
            {booking?.package?.name && (
              <div className="rounded-2xl bg-secondary/40 px-4 py-3 sm:col-span-2">
                <dt className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Booking
                </dt>
                <dd className="mt-1 truncate text-sm font-semibold text-foreground">{booking.package.name}</dd>
              </div>
            )}
            {booking?.totalAmount !== undefined && (
              <div className="rounded-2xl bg-secondary/40 px-4 py-3">
                <dt className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Booking total
                </dt>
                <dd className="mt-1 font-heading text-xl leading-none font-semibold text-foreground">
                  {formatCurrency(booking.totalAmount)}
                </dd>
              </div>
            )}
            {(transactionId || booking?.payment?.transactionId) && (
              <div className="rounded-2xl bg-secondary/40 px-4 py-3">
                <dt className="text-[0.62rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Reference
                </dt>
                <dd className="mt-1 font-mono text-[0.7rem] font-semibold break-all text-foreground">
                  {transactionId || booking?.payment?.transactionId}
                </dd>
              </div>
            )}
          </dl>
        )}

        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button
            render={<Link href={primary.href} />}
            className="h-12 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
          >
            <PrimaryIcon className="size-4" /> {primary.label}
          </Button>
          <Button render={<Link href={secondary.href} />} variant="outline" className="h-12 rounded-full px-6 text-sm font-semibold">
            <SecondaryIcon className="size-4" /> {secondary.label}
          </Button>
          {onRetry && (
            <Button
              type="button"
              variant="ghost"
              onClick={onRetry}
              className="h-12 rounded-full px-5 text-sm font-medium text-muted-foreground hover:text-primary"
            >
              <RefreshCw className="size-4" /> Refresh status
            </Button>
          )}
        </div>

        {footnote && (
          <p className="mx-auto mt-6 max-w-md rounded-2xl bg-secondary/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {footnote}
          </p>
        )}
      </div>
    </div>
  );
}
