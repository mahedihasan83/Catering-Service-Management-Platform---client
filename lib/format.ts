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
  pending: "bg-gold-soft text-gold-foreground ring-gold/30",
  confirmed: "bg-primary/12 text-primary ring-primary/20",
  preparation: "bg-info/15 text-info ring-info/25",
  in_progress: "bg-plum/15 text-plum ring-plum/25",
  completed: "bg-success/15 text-success ring-success/25",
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
  unpaid: "bg-gold-soft text-gold-foreground ring-gold/30",
  pending: "bg-info/15 text-info ring-info/25",
  paid: "bg-success/15 text-success ring-success/25",
  failed: "bg-destructive/10 text-destructive ring-destructive/20",
  refunded: "bg-muted text-muted-foreground ring-border",
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const TRANSACTION_STATUS_STYLES: Record<TransactionStatus, string> = {
  pending: "bg-warning/15 text-warning ring-warning/25",
  paid: "bg-success/15 text-success ring-success/25",
  failed: "bg-destructive/10 text-destructive ring-destructive/20",
  cancelled: "bg-muted text-muted-foreground ring-border",
  refunded: "bg-muted text-muted-foreground ring-border",
};

export const ROLE_LABELS: Record<Role, string> = {
  customer: "Customer",
  manager: "Catering Manager",
  admin: "Admin",
};

// Kept in sync with the server's MENU_CATEGORIES validation enum.
export const FOOD_CATEGORIES = [
  "Main Course",
  "Appetizer",
  "Dessert",
  "Beverage",
  "Snacks",
  "Others",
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

/**
 * Turn the `?error=` code BetterAuth appends after a failed OAuth callback
 * (or the message thrown while starting the social sign-in) into a clear,
 * actionable message. Configuration problems (e.g. a redirect URI that is not
 * registered in Google Cloud Console) are explained instead of showing raw codes.
 */
export function friendlyOAuthError(code?: string | null, fallback: string | null = null): string | null {
  if (!code) return fallback;
  let decoded = code;
  try {
    decoded = decodeURIComponent(code);
  } catch {
    // keep the raw value when it is not URI-encoded
  }
  const key = decoded.toLowerCase();
  if (key.includes("access_denied") || key.includes("cancelled") || key.includes("canceled")) {
    return "Google sign-in was cancelled. You can try again or continue with email.";
  }
  if (key.includes("state")) {
    return "Your Google sign-in session expired or the browser blocked its cookie. Please try again.";
  }
  if (
    key.includes("redirect_uri") ||
    key.includes("invalid_client") ||
    key.includes("invalid_request") ||
    key.includes("not_enabled") ||
    key.includes("redirect")
  ) {
    return "Google sign-in isn't configured for this address yet. Add this site's /api/auth/callback/google URL to the Google OAuth client, or continue with email.";
  }
  if (key.includes("account_not_linked") || key.includes("linked")) {
    return "An account with this email already exists with a different sign-in method. Sign in with your email and password instead.";
  }
  if (key.includes("too many") || key.includes("rate")) {
    return "Too many sign-in attempts. Please wait a moment and try again.";
  }
  if (key.includes("google sign-in") || key.includes("google sign-up")) return fallback;
  return fallback ?? null;
}
