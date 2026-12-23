import { format, isValid, parseISO } from "date-fns";
import type { BookingStatus, PaymentStatus, Role, TransactionStatus } from "@/types";

export function formatCurrency(amount: number | null | undefined): string {
  const value = Number(amount ?? 0);
  return `৳${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function formatNumber(value: number | null | undefined): string {
  return Number(value ?? 0).toLocaleString("en-IN");
}

function toDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : parseISO(value);
  return isValid(date) ? date : null;
}

export function formatDate(value?: string | Date | null, fallback = "—"): string {
  const date = toDate(value);
  return date ? format(date, "dd MMM yyyy") : fallback;
}

export function formatDateTime(value?: string | Date | null, fallback = "—"): string {
  const date = toDate(value);
  return date ? format(date, "dd MMM yyyy, h:mm a") : fallback;
}

export function formatShortDate(value?: string | Date | null, fallback = "—"): string {
  const date = toDate(value);
  return date ? format(date, "dd MMM") : fallback;
}

export function toInputDate(value?: string | Date | null): string {
  const date = toDate(value);
  return date ? format(date, "yyyy-MM-dd") : "";
}

export function todayInputDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return format(d, "yyyy-MM-dd");
}

// ── Status display maps ──────────────────────────────────────────────────────

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparation: "Preparation",
  in_progress: "In Progress",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const BOOKING_STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-gold-soft text-[#7a4d08] ring-gold/30",
  confirmed: "bg-[#e3efe8] text-[#1f4d3a] ring-[#1f4d3a]/20",
  preparation: "bg-[#e8ecf7] text-[#34497a] ring-[#34497a]/20",
  in_progress: "bg-[#f3e8f7] text-[#6b3a7a] ring-[#6b3a7a]/20",
  completed: "bg-[#dff1e6] text-[#14532d] ring-[#14532d]/20",
  rejected: "bg-destructive/10 text-destructive ring-destructive/20",
  cancelled: "bg-muted text-muted-foreground ring-border",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  unpaid: "bg-gold-soft text-[#7a4d08] ring-gold/30",
  pending: "bg-[#e8ecf7] text-[#34497a] ring-[#34497a]/20",
  paid: "bg-[#dff1e6] text-[#14532d] ring-[#14532d]/20",
  failed: "bg-destructive/10 text-destructive ring-destructive/20",
  refunded: "bg-muted text-muted-foreground ring-border",
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const TRANSACTION_STATUS_STYLES: Record<TransactionStatus, string> = {
  pending: "bg-[#e8ecf7] text-[#34497a] ring-[#34497a]/20",
  paid: "bg-[#dff1e6] text-[#14532d] ring-[#14532d]/20",
  failed: "bg-destructive/10 text-destructive ring-destructive/20",
  refunded: "bg-muted text-muted-foreground ring-border",
};

export const ROLE_LABELS: Record<Role, string> = {
  customer: "Customer",
  manager: "Catering Manager",
  admin: "Admin",
};

export const FOOD_CATEGORIES = [
  "Main Course",
  "Appetizer",
  "Dessert",
  "Beverage",
  "Side Dish",
  "Salad",
  "Bread",
  "Other",
] as const;

export const EVENT_TYPES = [
  "Wedding",
  "Birthday Party",
  "Corporate Event",
  "Family Gathering",
  "Outdoor Event",
  "Anniversary",
  "Other",
] as const;

export const CUSTOMER_BOOKING_STEPS: Array<{ key: BookingStatus; label: string; description: string }> = [
  { key: "pending", label: "Request submitted", description: "Waiting for the manager's review" },
  { key: "confirmed", label: "Confirmed", description: "The catering manager accepted your request" },
  { key: "preparation", label: "Preparation", description: "The team has started preparing for your event" },
  { key: "in_progress", label: "In Progress", description: "Catering service is being delivered" },
  { key: "completed", label: "Completed", description: "Service delivered — payment is now available" },
];

export function getBookingStepIndex(status: BookingStatus): number {
  return CUSTOMER_BOOKING_STEPS.findIndex((step) => step.key === status);
}

export const NEXT_EVENT_STATUS: Partial<Record<BookingStatus, "preparation" | "in_progress" | "completed">> = {
  confirmed: "preparation",
  preparation: "in_progress",
  in_progress: "completed",
};

export function getInitials(name?: string | null): string {
  if (!name) return "CP";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function humanize(value?: string | null): string {
  if (!value) return "—";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string") return error;
  return "Something went wrong. Please try again.";
}
