"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  Eye,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/status-badges";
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
import { formatCurrency, formatDate, getErrorMessage } from "@/lib/format";
import { addManagerSchema, type AddManagerValues } from "@/lib/validations";
import { cn } from "@/lib/utils";
import type { ManagerProfile } from "@/types";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

const EMPTY_MANAGER_FORM: AddManagerValues = {
  name: "",
  email: "",
  password: "",
  businessName: "",
  contactNumber: "",
  businessAddress: "",
  businessDescription: "",
};

function AddManagerDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddManagerValues>({
    resolver: zodResolver(addManagerSchema),
    defaultValues: EMPTY_MANAGER_FORM,
    mode: "onTouched",
  });

  useEffect(() => {
    if (open) reset(EMPTY_MANAGER_FORM);
  }, [open, reset]);

  const onSubmit = async (values: AddManagerValues) => {
    try {
      const manager = await api.admin.managers.create({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        businessName: values.businessName.trim(),
        contactNumber: values.contactNumber?.trim() || undefined,
        businessAddress: values.businessAddress?.trim() || undefined,
        businessDescription: values.businessDescription?.trim() || undefined,
      });
      toast.success("Catering manager added", {
        description: `${manager.businessName || manager.name} can now sign in with the credentials you set.`,
      });
      onOpenChange(false);
      onCreated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const inputClass = (invalid?: boolean) => cn("input-base h-11", invalid && "border-destructive");

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[1.5rem] p-5 sm:max-w-lg sm:p-6">
        <DialogHeader>
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <UserPlus className="size-5" />
          </span>
          <DialogTitle className="mt-2 font-heading text-2xl font-medium text-foreground">
            Add a catering manager
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Create an authorised partner account directly. Share the temporary password with them so they can sign in
            and start publishing packages.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="am-name" className="mb-1.5 block text-sm font-medium text-foreground">
                Full name <span className="text-destructive">*</span>
              </label>
              <input
                id="am-name"
                type="text"
                placeholder="e.g. Rafiqul Islam"
                aria-invalid={Boolean(errors.name)}
                className={inputClass(Boolean(errors.name))}
                {...register("name")}
              />
              <FieldError message={errors.name?.message} />
            </div>
            <div>
              <label htmlFor="am-email" className="mb-1.5 block text-sm font-medium text-foreground">
                Email <span className="text-destructive">*</span>
              </label>
              <input
                id="am-email"
                type="email"
                autoComplete="off"
                placeholder="manager@example.com"
                aria-invalid={Boolean(errors.email)}
                className={inputClass(Boolean(errors.email))}
                {...register("email")}
              />
              <FieldError message={errors.email?.message} />
            </div>
            <div>
              <label htmlFor="am-business" className="mb-1.5 block text-sm font-medium text-foreground">
                Business name <span className="text-destructive">*</span>
              </label>
              <input
                id="am-business"
                type="text"
                placeholder="e.g. Dhaka Feast Caterers"
                aria-invalid={Boolean(errors.businessName)}
                className={inputClass(Boolean(errors.businessName))}
                {...register("businessName")}
              />
              <FieldError message={errors.businessName?.message} />
            </div>
            <div>
              <label htmlFor="am-password" className="mb-1.5 block text-sm font-medium text-foreground">
                Temporary password <span className="text-destructive">*</span>
              </label>
              <input
                id="am-password"
                type="text"
                autoComplete="new-password"
                placeholder="Min. 8 chars with a letter & number"
                aria-invalid={Boolean(errors.password)}
                className={inputClass(Boolean(errors.password))}
                {...register("password")}
              />
              <FieldError message={errors.password?.message} />
            </div>
            <div>
              <label htmlFor="am-phone" className="mb-1.5 block text-sm font-medium text-foreground">
                Contact number
              </label>
              <input
                id="am-phone"
                type="tel"
                placeholder="+880 17XX-XXXXXX"
                className={inputClass(Boolean(errors.contactNumber))}
                {...register("contactNumber")}
              />
              <FieldError message={errors.contactNumber?.message} />
            </div>
            <div>
              <label htmlFor="am-address" className="mb-1.5 block text-sm font-medium text-foreground">
                Business address
              </label>
              <input
                id="am-address"
                type="text"
                placeholder="Kitchen / service area"
                className={inputClass(Boolean(errors.businessAddress))}
                {...register("businessAddress")}
              />
              <FieldError message={errors.businessAddress?.message} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="am-description" className="mb-1.5 block text-sm font-medium text-foreground">
                About the business
              </label>
              <textarea
                id="am-description"
                rows={3}
                placeholder="Specialities, signature dishes, service style…"
                className={cn("input-base min-h-20 resize-y py-2.5", errors.businessDescription && "border-destructive")}
                {...register("businessDescription")}
              />
              <FieldError message={errors.businessDescription?.message} />
            </div>
          </div>

          <DialogFooter className="mt-2 rounded-none border-t border-border/70 bg-transparent p-0 pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="h-11 rounded-full px-5 text-sm"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
            >
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              {isSubmitting ? "Creating account…" : "Authorise manager"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ManagerDetailsDialog({
  managerId,
  onClose,
  onToggleActive,
}: {
  managerId: string | null;
  onClose: () => void;
  onToggleActive: (manager: ManagerProfile) => void;
}) {
  const { data, loading, error, reload } = useAsyncData(
    () => (managerId ? api.admin.managers.get(managerId) : Promise.resolve(null)),
    [managerId],
  );

  const manager = data?.manager;
  const packages = data?.packages ?? [];
  const bookings = data?.bookings ?? [];

  return (
    <Dialog open={Boolean(managerId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[1.5rem] p-5 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-medium text-foreground">Manager details</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Profile, published packages and booking activity for this partner.
          </DialogDescription>
        </DialogHeader>

        {loading && !data ? (
          <div className="space-y-4">
            <div className="h-32 animate-pulse rounded-2xl bg-muted/70" />
            <div className="h-40 animate-pulse rounded-2xl bg-muted/70" />
          </div>
        ) : error && !data ? (
          <ErrorState title="We couldn't load this manager" message={error} onRetry={reload} />
        ) : manager ? (
          <div className="mt-2 space-y-5">
            {/* Identity */}
            <div className="flex flex-col gap-4 rounded-2xl bg-secondary/35 p-4 sm:flex-row sm:items-center">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-card ring-1 ring-border">
                {manager.businessImage ? (
                  <SafeImage src={manager.businessImage} alt={manager.businessName || manager.name} />
                ) : (
                  <Building2 className="size-7 text-primary" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-xl leading-snug font-medium text-foreground">
                    {manager.businessName || manager.name}
                  </h3>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold",
                      manager.isActive ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive",
                    )}
                  >
                    {manager.isActive ? <CheckCircle2 className="size-3" /> : <Power className="size-3" />}
                    {manager.isActive ? "Active" : "Deactivated"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-foreground/80">{manager.name}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <a href={`mailto:${manager.email}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                    <Mail className="size-3.5" /> {manager.email}
                  </a>
                  {(manager.contactNumber || manager.phone) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="size-3.5" /> {manager.contactNumber || manager.phone}
                    </span>
                  )}
                  {manager.businessAddress && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5" /> {manager.businessAddress}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {manager.businessDescription && (
              <p className="rounded-2xl bg-background px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                {manager.businessDescription}
              </p>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-border/80 bg-card px-4 py-3">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Packages</p>
                <p className="mt-1 font-heading text-2xl leading-none font-semibold text-foreground">{packages.length}</p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card px-4 py-3">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Bookings</p>
                <p className="mt-1 font-heading text-2xl leading-none font-semibold text-foreground">{bookings.length}</p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card px-4 py-3">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Revenue</p>
                <p className="mt-1 font-heading text-2xl leading-none font-semibold text-foreground">
                  {formatCurrency(manager.revenue ?? 0)}
                </p>
              </div>
            </div>

            {/* Packages */}
            <div>
              <p className="flex items-center gap-1.5 text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <Package className="size-3.5 text-gold" /> Packages ({packages.length})
              </p>
              {packages.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-secondary/35 px-4 py-4 text-sm text-muted-foreground">
                  This manager hasn&apos;t published any packages yet.
                </p>
              ) : (
                <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  {packages.map((pkg) => (
                    <li key={pkg.id} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/50 p-2.5">
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-secondary">
                        <SafeImage src={pkg.image} alt={pkg.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{pkg.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(pkg.pricePerPerson)} / person · {pkg.menuItems?.length ?? 0} items
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {pkg.isVisible === false && (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6rem] font-semibold text-muted-foreground">
                              Hidden
                            </span>
                          )}
                          {pkg.isAvailable === false && (
                            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[0.6rem] font-semibold text-destructive">
                              Unavailable
                            </span>
                          )}
                          {pkg.isFeatured && (
                            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[0.6rem] font-semibold text-gold-foreground">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Bookings */}
            <div>
              <p className="flex items-center gap-1.5 text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <CalendarCheck className="size-3.5 text-gold" /> Recent bookings ({bookings.length})
              </p>
              {bookings.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-secondary/35 px-4 py-4 text-sm text-muted-foreground">
                  No customer bookings for this manager yet.
                </p>
              ) : (
                <ul className="mt-2.5 divide-y divide-border/70 rounded-2xl border border-border/70 bg-background/50">
                  {bookings.slice(0, 6).map((booking) => (
                    <li key={booking.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-foreground">
                            {booking.package?.name ?? "Catering package"}
                          </p>
                          <BookingStatusBadge status={booking.status} />
                          <PaymentStatusBadge status={booking.paymentStatus} />
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {booking.customer?.name ?? "Customer"} · {formatDate(booking.eventDate)} · {booking.guestCount}{" "}
                          guests
                        </p>
                      </div>
                      <p className="shrink-0 font-heading text-base font-semibold text-foreground">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <DialogFooter className="rounded-none border-t border-border/70 bg-transparent p-0 pt-4">
              <Button variant="outline" onClick={onClose} className="h-10 rounded-full px-5 text-sm">
                Close
              </Button>
              <Button
                onClick={() => {
                  onToggleActive(manager);
                  onClose();
                }}
                className={cn(
                  "h-10 rounded-full px-5 text-sm font-semibold",
                  manager.isActive
                    ? "bg-destructive text-white hover:bg-destructive/90"
                    : "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                <Power className="size-4" />
                {manager.isActive ? "Deactivate manager" : "Reactivate manager"}
              </Button>
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function AdminManagersClient() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<ManagerProfile | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, loading, error, reload, setData } = useAsyncData(
    () => api.admin.managers.list(search ? { search } : {}),
    [search],
  );

  const managers = data ?? [];
  const activeCount = managers.filter((manager) => manager.isActive).length;

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    const next = !statusTarget.isActive;
    try {
      const updated = await api.admin.managers.setActive(statusTarget.id, next);
      setData((prev) =>
        (prev ?? []).map((manager) =>
          manager.id === statusTarget.id ? { ...manager, ...updated, isActive: updated?.isActive ?? next } : manager,
        ),
      );
      toast.success(next ? "Manager reactivated" : "Manager deactivated", {
        description: next
          ? `${statusTarget.businessName || statusTarget.name} can sign in and accept bookings again.`
          : `${statusTarget.businessName || statusTarget.name} can no longer access the manager dashboard.`,
      });
      setStatusTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Partner network
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Catering managers, <span className="text-primary italic">authorised by you.</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Add verified partners, review their packages and bookings, and control who can operate on the platform.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={reload} variant="outline" disabled={loading} className="h-11 rounded-full px-4 text-sm">
              <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
            </Button>
            <Button
              onClick={() => setAddOpen(true)}
              className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
            >
              <UserPlus className="size-4" /> Add manager
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search managers by name, business, email or phone…"
              aria-label="Search catering managers"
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
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-secondary/60 px-4 text-sm font-medium text-secondary-foreground">
            <Users className="size-4 text-primary" />
            {loading && !data ? "Loading…" : `${managers.length} total · ${activeCount} active`}
          </div>
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={5} columns={4} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load managers" message={error} onRetry={reload} />
      ) : managers.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={search ? "No managers match your search" : "No catering managers yet"}
          description={
            search
              ? "Try a different business name, contact person or email address."
              : "Add your first verified catering partner so they can publish packages and accept bookings."
          }
          action={
            search ? (
              <Button variant="outline" onClick={() => setSearchInput("")} className="h-10 rounded-full px-5">
                Clear search
              </Button>
            ) : (
              <Button onClick={() => setAddOpen(true)} className="h-10 rounded-full px-5">
                <UserPlus className="size-4" /> Add manager
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-[1.5rem] border border-border/80 bg-card">
          <div className="hidden grid-cols-[1.5fr_1fr_0.7fr_0.7fr_auto] gap-4 border-b border-border/70 bg-secondary/35 px-5 py-3 text-[0.64rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:grid">
            <span>Manager / business</span>
            <span>Contact</span>
            <span>Activity</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className={cn("divide-y divide-border/70 transition-opacity", loading && "opacity-60")}>
            {managers.map((manager) => (
              <li
                key={manager.id}
                className="grid gap-3 px-5 py-4 text-sm lg:grid-cols-[1.5fr_1fr_0.7fr_0.7fr_auto] lg:items-center lg:gap-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {manager.businessImage ? (
                    <span className="size-11 shrink-0 overflow-hidden rounded-2xl bg-secondary">
                      <SafeImage src={manager.businessImage} alt={manager.businessName || manager.name} />
                    </span>
                  ) : (
                    <UserAvatar
                      name={manager.businessName || manager.name}
                      image={manager.image}
                      className="size-11 rounded-2xl text-xs"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{manager.businessName || manager.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{manager.name}</p>
                    <p className="truncate text-[0.68rem] text-muted-foreground">{manager.email}</p>
                  </div>
                </div>

                <div className="min-w-0 text-xs text-muted-foreground">
                  <p className="truncate">{manager.contactNumber || manager.phone || "No phone added"}</p>
                  <p className="mt-0.5 line-clamp-2">{manager.businessAddress || "No address added"}</p>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <Package className="size-3.5 text-gold" /> {manager.packageCount ?? 0}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <CalendarCheck className="size-3.5 text-gold" /> {manager.bookingCount ?? 0}
                  </span>
                </div>

                <div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.66rem] font-semibold",
                      manager.isActive ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive",
                    )}
                  >
                    {manager.isActive ? <CheckCircle2 className="size-3" /> : <Power className="size-3" />}
                    {manager.isActive ? "Active" : "Deactivated"}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewId(manager.id)}
                    className="h-9 rounded-full px-3.5 text-xs font-semibold"
                  >
                    <Eye className="size-3.5" /> View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStatusTarget(manager)}
                    className={cn(
                      "h-9 rounded-full px-3.5 text-xs font-semibold",
                      manager.isActive
                        ? "border-destructive/30 text-destructive hover:bg-destructive/5"
                        : "border-primary/30 text-primary hover:bg-primary/5",
                    )}
                  >
                    <Power className="size-3.5" /> {manager.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-secondary/45 px-4 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-primary" /> Managers are created and authorised exclusively by admins —
          users can never self-assign a manager role.
        </span>
        <Link href="/dashboard/admin/customers" className="font-semibold text-primary hover:underline">
          View customers
        </Link>
      </div>

      <AddManagerDialog open={addOpen} onOpenChange={setAddOpen} onCreated={reload} />

      <ManagerDetailsDialog managerId={viewId} onClose={() => setViewId(null)} onToggleActive={setStatusTarget} />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
        title={
          statusTarget?.isActive
            ? `Deactivate ${statusTarget?.businessName || statusTarget?.name}?`
            : `Reactivate ${statusTarget?.businessName || statusTarget?.name}?`
        }
        description={
          statusTarget?.isActive
            ? "This manager will be signed out of their dashboard and blocked from managing packages or bookings until you reactivate them. Existing bookings and payment records are kept."
            : "The manager will regain access to their dashboard and can accept new booking requests immediately."
        }
        confirmLabel={statusTarget?.isActive ? "Deactivate manager" : "Reactivate manager"}
        destructive={Boolean(statusTarget?.isActive)}
        onConfirm={handleToggleStatus}
      />
    </div>
  );
}
