import {
  BOOKING_STATUS_LABELS,
  BOOKING_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
  TRANSACTION_STATUS_LABELS,
  TRANSACTION_STATUS_STYLES,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingStatus, PaymentStatus, TransactionStatus } from "@/types";

function Badge({ label, style, dot = true }: { label: string; style: string; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold whitespace-nowrap ring-1 ring-inset",
        style,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />}
      {label}
    </span>
  );
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge
      label={BOOKING_STATUS_LABELS[status] ?? status}
      style={BOOKING_STATUS_STYLES[status] ?? "bg-muted text-muted-foreground ring-border"}
    />
  );
}

export function PaymentStatusBadge({ status }: { status?: PaymentStatus | null }) {
  const key = (status ?? "unpaid") as PaymentStatus;
  return (
    <Badge
      label={PAYMENT_STATUS_LABELS[key] ?? key}
      style={PAYMENT_STATUS_STYLES[key] ?? "bg-muted text-muted-foreground ring-border"}
      dot={false}
    />
  );
}

export function TransactionStatusBadge({ status }: { status: TransactionStatus }) {
  return (
    <Badge
      label={TRANSACTION_STATUS_LABELS[status] ?? status}
      style={TRANSACTION_STATUS_STYLES[status] ?? "bg-muted text-muted-foreground ring-border"}
    />
  );
}
