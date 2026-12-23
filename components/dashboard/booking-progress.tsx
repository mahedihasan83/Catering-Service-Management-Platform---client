import { Check, CircleDashed, XCircle } from "lucide-react";

import { CUSTOMER_BOOKING_STEPS, getBookingStepIndex } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/types";

export function BookingProgress({ status }: { status: BookingStatus }) {
  if (status === "rejected" || status === "cancelled") {
    return (
      <div
        className={cn(
          "flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm",
          status === "rejected"
            ? "border-destructive/25 bg-destructive/5 text-destructive"
            : "border-border bg-muted/50 text-muted-foreground",
        )}
      >
        <XCircle className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-semibold">
            {status === "rejected" ? "This booking request was not accepted" : "This booking was cancelled"}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed opacity-85">
            {status === "rejected"
              ? "The catering manager couldn't accommodate this event. You can explore other packages or request a different date."
              : "No payment is due for this booking. You can submit a new request any time."}
          </p>
        </div>
      </div>
    );
  }

  const activeIndex = getBookingStepIndex(status);

  return (
    <ol className="grid gap-3 sm:grid-cols-5 sm:gap-0">
      {CUSTOMER_BOOKING_STEPS.map((step, index) => {
        const done = index < activeIndex;
        const current = index === activeIndex;
        return (
          <li key={step.key} className="relative flex gap-3 sm:flex-col sm:items-center sm:gap-2 sm:text-center">
            {index < CUSTOMER_BOOKING_STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-4 left-[0.9rem] hidden h-0.5 w-[calc(100%+0.6rem)] sm:block",
                  index < activeIndex ? "bg-primary" : "bg-border",
                )}
                style={{ left: "calc(50% + 1rem)", width: "calc(100% - 1.5rem)" }}
              />
            )}
            <span
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-4 ring-card transition",
                done && "bg-primary text-primary-foreground",
                current && "bg-gold text-sidebar-primary-foreground shadow-[0_0_0_5px_var(--gold-soft)]",
                !done && !current && "bg-secondary text-muted-foreground",
              )}
            >
              {done ? <Check className="size-4" /> : current ? <CircleDashed className="size-4" /> : index + 1}
            </span>
            <div className="min-w-0 sm:px-1">
              <p
                className={cn(
                  "text-sm font-semibold",
                  current ? "text-foreground" : done ? "text-primary" : "text-muted-foreground",
                )}
              >
                {step.label}
              </p>
              <p className="mt-0.5 hidden text-[0.7rem] leading-snug text-muted-foreground sm:block">
                {step.description}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
