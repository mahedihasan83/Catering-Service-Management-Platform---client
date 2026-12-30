"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { SafeImage } from "@/components/site/safe-image";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { EVENT_TYPES, formatCurrency, getErrorMessage, todayInputDate } from "@/lib/format";
import { createBookingSchema, type BookingFormValues } from "@/lib/validations";
import { cn } from "@/lib/utils";

interface BookingRequestClientProps {
  packageId: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    address?: string | null;
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
      <AlertCircle className="size-3.5" /> {message}
    </p>
  );
}

export function BookingRequestClient({ packageId, user }: BookingRequestClientProps) {
  const router = useRouter();
  const { data: pkg, loading, error, reload } = useAsyncData(() => api.packages.get(packageId), [packageId]);
  const [submitting, setSubmitting] = useState(false);
  const bookingSchema = useMemo(() => createBookingSchema(pkg?.minGuests ?? 1), [pkg?.minGuests]);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      eventType: "",
      eventDate: "",
      location: user.address ?? "",
      guestCount: 100,
      contactPhone: user.phone ?? "",
      specialInstructions: "",
    },
    mode: "onTouched",
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = form;

  useEffect(() => {
    if (pkg) {
      setValue("guestCount", pkg.minGuests, { shouldValidate: false });
    }
  }, [pkg, setValue]);

  const guestCount = Number(watch("guestCount")) || 0;
  const total = pkg && guestCount > 0 ? pkg.pricePerPerson * guestCount : 0;
  const belowMinimum = Boolean(pkg && guestCount > 0 && guestCount < pkg.minGuests);

  const onSubmit = async (values: BookingFormValues) => {
    if (!pkg) return;
    if (values.guestCount < pkg.minGuests) {
      setError("guestCount", {
        type: "manual",
        message: `This package requires at least ${pkg.minGuests} guests`,
      });
      return;
    }

    setSubmitting(true);
    try {
      // Only event details are sent — the server computes the total from the package price
      const booking = await api.bookings.create({
        packageId: pkg.id,
        eventType: values.eventType,
        eventDate: new Date(`${values.eventDate}T12:00:00`).toISOString(),
        location: values.location,
        guestCount: values.guestCount,
        contactPhone: values.contactPhone,
        specialInstructions: values.specialInstructions || undefined,
      });

      toast.success("Booking request submitted!", {
        description: "The catering manager will review your event details shortly.",
      });
      router.push(`/dashboard/customer/bookings/${booking.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const menuPreview = useMemo(() => pkg?.menuItems?.slice(0, 5) ?? [], [pkg]);

  if (loading && !pkg) {
    return (
      <div className="container-x py-12">
        <div className="h-4 w-48 animate-pulse rounded-full bg-muted" />
        <div className="mt-6 h-11 w-2/3 animate-pulse rounded-full bg-muted" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="h-[32rem] animate-pulse rounded-[1.8rem] bg-muted" />
          <div className="h-[26rem] animate-pulse rounded-[1.8rem] bg-muted" />
        </div>
      </div>
    );
  }

  if (error && !pkg) {
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" />
        </span>
        <h1 className="mt-5 font-heading text-3xl font-medium">We couldn&apos;t load this package</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
        <div className="mt-7 flex gap-3">
          <Button onClick={reload} className="h-11 rounded-full px-5">
            <RefreshCw className="size-4" /> Try again
          </Button>
          <Button render={<Link href="/packages" />} variant="outline" className="h-11 rounded-full px-5">
            Back to packages
          </Button>
        </div>
      </div>
    );
  }

  if (!pkg) return null;

  if (pkg.isAvailable === false) {
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground">
          <Info className="size-6" />
        </span>
        <h1 className="mt-5 font-heading text-3xl font-medium">This package is currently unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          The catering manager has paused bookings for this menu. Explore other packages from our verified partners.
        </p>
        <Button render={<Link href="/packages" />} className="mt-7 h-11 rounded-full px-5">
          Explore other packages
        </Button>
      </div>
    );
  }

  return (
    <div className="container-x py-10 lg:py-14">
      <Link
        href={`/packages/${pkg.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-primary"
      >
        <ArrowLeft className="size-4" /> Back to package details
      </Link>

      <div className="mt-6 max-w-2xl">
        <span className="eyebrow">
          <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> Booking request
        </span>
        <h1 className="mt-3 text-3xl leading-[1.08] font-medium tracking-[-0.03em] text-foreground sm:text-[2.7rem]">
          Tell us about <span className="text-primary italic">your event.</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Share a few details and the catering manager will confirm availability. Nothing is charged now — you pay
          the full amount only after the event is served.
        </p>
      </div>

      <div className="mt-9 grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="rounded-[1.8rem] border border-border/80 bg-card p-5 shadow-[0_24px_55px_-40px_rgba(24,45,35,0.55)] sm:p-8"
        >
          <div className="flex items-center justify-between gap-4 border-b border-border/70 pb-5">
            <div>
              <h2 className="font-heading text-2xl font-medium text-foreground">Event details</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Requesting as <span className="font-medium text-foreground">{user.name}</span> ({user.email})
              </p>
            </div>
            <span className="hidden size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground sm:flex">
              <CalendarDays className="size-5" />
            </span>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="eventType" className="mb-1.5 block text-sm font-medium text-foreground">
                Event type <span className="text-destructive">*</span>
              </label>
              <select
                id="eventType"
                aria-invalid={Boolean(errors.eventType)}
                className={cn("input-base", errors.eventType && "border-destructive")}
                {...register("eventType")}
              >
                <option value="">Select an occasion</option>
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <FieldError message={errors.eventType?.message} />
            </div>

            <div>
              <label htmlFor="eventDate" className="mb-1.5 block text-sm font-medium text-foreground">
                Event date <span className="text-destructive">*</span>
              </label>
              <input
                id="eventDate"
                type="date"
                min={todayInputDate()}
                aria-invalid={Boolean(errors.eventDate)}
                className={cn("input-base", errors.eventDate && "border-destructive")}
                {...register("eventDate")}
              />
              <FieldError message={errors.eventDate?.message} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="location" className="mb-1.5 block text-sm font-medium text-foreground">
                Event location <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="location"
                  type="text"
                  placeholder="House / community centre, road, area, city"
                  aria-invalid={Boolean(errors.location)}
                  className={cn("input-base pl-10", errors.location && "border-destructive")}
                  {...register("location")}
                />
              </div>
              <FieldError message={errors.location?.message} />
            </div>

            <div>
              <label htmlFor="guestCount" className="mb-1.5 block text-sm font-medium text-foreground">
                Number of guests <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="guestCount"
                  type="number"
                  min={pkg.minGuests}
                  step={1}
                  inputMode="numeric"
                  aria-invalid={Boolean(errors.guestCount) || belowMinimum}
                  className={cn(
                    "input-base pl-10",
                    (errors.guestCount || belowMinimum) && "border-destructive",
                  )}
                  {...register("guestCount", { valueAsNumber: true })}
                />
              </div>
              {belowMinimum ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
                  <AlertCircle className="size-3.5" /> This package requires at least {pkg.minGuests} guests
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-muted-foreground">Minimum {pkg.minGuests} guests for this package</p>
              )}
              <FieldError message={errors.guestCount?.message} />
            </div>

            <div>
              <label htmlFor="contactPhone" className="mb-1.5 block text-sm font-medium text-foreground">
                Contact phone <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="contactPhone"
                  type="tel"
                  placeholder="017XXXXXXXX"
                  autoComplete="tel"
                  aria-invalid={Boolean(errors.contactPhone)}
                  className={cn("input-base pl-10", errors.contactPhone && "border-destructive")}
                  {...register("contactPhone")}
                />
              </div>
              <FieldError message={errors.contactPhone?.message} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="specialInstructions" className="mb-1.5 block text-sm font-medium text-foreground">
                Special instructions <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="specialInstructions"
                rows={4}
                placeholder="Dietary requirements, serving time, menu swaps, décor notes…"
                aria-invalid={Boolean(errors.specialInstructions)}
                className={cn("input-base min-h-28 resize-y py-2.5", errors.specialInstructions && "border-destructive")}
                {...register("specialInstructions")}
              />
              <FieldError message={errors.specialInstructions?.message} />
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-secondary/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            CaterPro never asks for an advance or partial payment. After the manager marks your event as completed, the
            full amount becomes payable securely from your dashboard.
          </div>

          <div className="mt-7 flex flex-col-reverse gap-3 border-t border-border/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button
              render={<Link href={`/packages/${pkg.id}`} />}
              variant="ghost"
              className="h-11 rounded-full px-5 text-sm"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !pkg.isAvailable}
              className="h-12 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Submitting request…
                </>
              ) : (
                <>
                  Submit booking request <Send className="size-4" />
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Summary */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-[1.8rem] border border-border/80 bg-card shadow-[0_24px_55px_-40px_rgba(24,45,35,0.55)]">
            <div className="flex gap-4 border-b border-border/70 p-5">
              <div className="size-24 shrink-0 overflow-hidden rounded-2xl bg-secondary">
                <SafeImage src={pkg.image} alt={pkg.name} />
              </div>
              <div className="min-w-0">
                <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  {pkg.category?.name}
                </p>
                <h3 className="mt-1 font-heading text-xl leading-snug font-medium text-foreground">{pkg.name}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {formatCurrency(pkg.pricePerPerson)} / person · min {pkg.minGuests} guests
                </p>
              </div>
            </div>

            {menuPreview.length > 0 && (
              <div className="border-b border-border/70 px-5 py-4">
                <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Included menu
                </p>
                <ul className="mt-2.5 space-y-1.5 text-sm text-foreground/80">
                  {menuPreview.map((item, index) => (
                    <li key={item.id || index} className="flex items-center gap-2">
                      <CheckCircle2 className="size-3.5 shrink-0 text-primary" /> {item.name}
                    </li>
                  ))}
                  {(pkg.menuItems?.length ?? 0) > menuPreview.length && (
                    <li className="text-xs text-muted-foreground">
                      + {(pkg.menuItems?.length ?? 0) - menuPreview.length} more items
                    </li>
                  )}
                </ul>
              </div>
            )}

            <div className="bg-secondary/35 px-5 py-5">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Price per person</span>
                <span className="font-medium text-foreground">{formatCurrency(pkg.pricePerPerson)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
                <span>Guests</span>
                <span className="font-medium text-foreground">× {guestCount > 0 ? guestCount : "—"}</span>
              </div>
              <div className="mt-4 flex items-end justify-between border-t border-border/80 pt-4">
                <div>
                  <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    Estimated total
                  </p>
                  <p className="mt-0.5 font-heading text-3xl leading-none font-semibold text-foreground">
                    {formatCurrency(total)}
                  </p>
                </div>
                <span className="rounded-full bg-gold-soft px-2.5 py-1 text-[0.65rem] font-semibold text-gold-foreground">
                  BDT
                </span>
              </div>
              <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                Estimate only. The final amount is calculated by the CaterPro server from the package&apos;s fixed
                price and your confirmed guest count.
              </p>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-border/80 bg-card p-5">
            <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              What happens next?
            </p>
            <ol className="mt-3.5 space-y-3 text-sm text-foreground/80">
              {[
                "The catering manager reviews your event and availability.",
                "You get a confirmation or a polite rejection with a reason.",
                "Track preparation and event progress from your dashboard.",
                "Pay the full amount once the event is marked completed.",
              ].map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span className="leading-snug">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
