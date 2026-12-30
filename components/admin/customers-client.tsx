"use client";

import { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Eye,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/status-badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/dashboard/states";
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
import { useSession } from "@/lib/auth-client";
import { formatCurrency, formatDate, getErrorMessage, ROLE_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CustomerProfile, Role } from "@/types";

const ROLE_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "Everyone" },
  { value: "customer", label: "Customers" },
  { value: "manager", label: "Managers" },
  { value: "admin", label: "Admins" },
];

const ROLE_STYLES: Record<Role, string> = {
  customer: "bg-secondary text-primary",
  manager: "bg-gold-soft text-gold-foreground",
  admin: "bg-primary text-primary-foreground",
};

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  customer: "Can explore packages, request bookings, pay after service and leave reviews.",
  manager: "Can publish packages and manage booking requests, events and revenue in the manager dashboard.",
  admin: "Full platform oversight: managers, customers, packages, categories, bookings and transactions.",
};

function CustomerDetailsDialog({
  customerId,
  onClose,
  onChangeRole,
}: {
  customerId: string | null;
  onClose: () => void;
  onChangeRole: (customer: CustomerProfile) => void;
}) {
  const { data, loading, error, reload } = useAsyncData(
    () => (customerId ? api.admin.customers.get(customerId) : Promise.resolve(null)),
    [customerId],
  );

  const user = data?.user;
  const bookings = data?.bookings ?? [];

  return (
    <Dialog open={Boolean(customerId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[1.5rem] p-5 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-medium text-foreground">Account details</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Profile, spending summary and booking history for this account.
          </DialogDescription>
        </DialogHeader>

        {loading && !data ? (
          <div className="space-y-4">
            <div className="h-32 animate-pulse rounded-2xl bg-muted/70" />
            <div className="h-40 animate-pulse rounded-2xl bg-muted/70" />
          </div>
        ) : error && !data ? (
          <ErrorState title="We couldn't load this account" message={error} onRetry={reload} />
        ) : user ? (
          <div className="mt-2 space-y-5">
            <div className="flex flex-col gap-4 rounded-2xl bg-secondary/35 p-4 sm:flex-row sm:items-center">
              <UserAvatar name={user.name} image={user.image} className="size-16 rounded-2xl text-lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-xl leading-snug font-medium text-foreground">{user.name}</h3>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold",
                      ROLE_STYLES[user.role] ?? ROLE_STYLES.customer,
                    )}
                  >
                    {ROLE_LABELS[user.role] ?? user.role}
                  </span>
                  {user.isActive === false && (
                    <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[0.65rem] font-semibold text-destructive">
                      Inactive
                    </span>
                  )}
                </div>
                <div className="mt-2 grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                  <a href={`mailto:${user.email}`} className="inline-flex items-center gap-1.5 break-all hover:text-primary">
                    <Mail className="size-3.5 shrink-0" /> {user.email}
                  </a>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5 shrink-0" /> {user.phone || "No phone provided"}
                  </span>
                  <span className="inline-flex items-start gap-1.5 sm:col-span-2">
                    <MapPin className="mt-0.5 size-3.5 shrink-0" /> {user.address || "No address provided"}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-border/80 bg-card px-4 py-3">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Bookings</p>
                <p className="mt-1 font-heading text-2xl leading-none font-semibold text-foreground">
                  {bookings.length || user.bookingCount || 0}
                </p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card px-4 py-3">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Total spent</p>
                <p className="mt-1 font-heading text-2xl leading-none font-semibold text-foreground">
                  {formatCurrency(data?.totalSpent ?? user.totalSpent ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card px-4 py-3">
                <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Joined</p>
                <p className="mt-1.5 text-sm font-semibold text-foreground">{formatDate(user.createdAt)}</p>
              </div>
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <CalendarCheck className="size-3.5 text-gold" /> Booking history ({bookings.length})
              </p>
              {bookings.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-secondary/35 px-4 py-4 text-sm text-muted-foreground">
                  This account hasn&apos;t requested any bookings yet.
                </p>
              ) : (
                <ul className="mt-2.5 divide-y divide-border/70 rounded-2xl border border-border/70 bg-background/50">
                  {bookings.slice(0, 8).map((booking) => (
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
                          {formatDate(booking.eventDate)} · {booking.guestCount} guests
                          {booking.bookingCode ? ` · #${booking.bookingCode}` : ""}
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
                  onChangeRole(user);
                  onClose();
                }}
                className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <UserCog className="size-4" /> Change role
              </Button>
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ChangeRoleDialog({
  customer,
  currentUserId,
  onClose,
  onUpdated,
}: {
  customer: CustomerProfile | null;
  currentUserId?: string;
  onClose: () => void;
  onUpdated: (customer: CustomerProfile, role: Role) => void;
}) {
  const [role, setRole] = useState<Role>(customer?.role ?? "customer");
  const [saving, setSaving] = useState(false);

  const isSelf = Boolean(customer && currentUserId && customer.id === currentUserId);
  const isDemotingAdmin = Boolean(customer?.role === "admin" && role !== "admin");

  const handleSave = async () => {
    if (!customer || isSelf || role === customer.role) return;
    setSaving(true);
    try {
      const updated = await api.admin.customers.updateRole(customer.id, role);
      toast.success("Role updated", {
        description: `${customer.name} is now ${role === "admin" ? "an admin" : role === "manager" ? "a catering manager" : "a customer"}.`,
      });
      onUpdated({ ...customer, ...updated, role: updated?.role ?? role }, role);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(customer)} onOpenChange={(open) => !saving && !open && onClose()}>
      <DialogContent className="rounded-[1.5rem] p-5 sm:max-w-md sm:p-6">
        <DialogHeader>
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <UserCog className="size-5" />
          </span>
          <DialogTitle className="mt-2 font-heading text-2xl font-medium text-foreground">Change account role</DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Choose what {customer?.name ?? "this account"} can do on CaterPro. Role changes take effect the next time
            they load the dashboard.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-2.5">
          {(["customer", "manager", "admin"] as Role[]).map((option) => {
            const selected = role === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setRole(option)}
                aria-pressed={selected}
                disabled={isSelf}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition",
                  selected
                    ? "border-primary bg-primary/[0.04] ring-1 ring-primary/30"
                    : "border-border/80 bg-background/40 hover:border-primary/30",
                  isSelf && "cursor-not-allowed opacity-60",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {selected && <CheckCircle2 className="size-3.5" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">{ROLE_LABELS[option]}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    {ROLE_DESCRIPTIONS[option]}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {isSelf ? (
          <p className="mt-3 rounded-2xl bg-secondary/55 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            You can&apos;t change the role of the account you&apos;re currently signed in with. Ask another admin to
            update it if needed.
          </p>
        ) : isDemotingAdmin ? (
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-destructive/5 px-4 py-3 text-xs leading-relaxed text-destructive">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            Demoting an admin removes access to the admin console. The server refuses this if it would remove the last
            remaining admin.
          </p>
        ) : null}

        <DialogFooter className="mt-2 rounded-none border-t border-border/70 bg-transparent p-0 pt-4">
          <Button variant="outline" disabled={saving} onClick={onClose} className="h-11 rounded-full px-5 text-sm">
            Keep current role
          </Button>
          <Button
            disabled={saving || !customer || isSelf || role === customer.role}
            onClick={handleSave}
            className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            Save new role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCustomersClient() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [viewId, setViewId] = useState<string | null>(null);
  const [roleTarget, setRoleTarget] = useState<CustomerProfile | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, loading, error, reload, setData } = useAsyncData(
    () => api.admin.customers.list({ search: search || undefined, role: role || undefined }),
    [search, role],
  );

  const customers = data ?? [];

  const handleRoleUpdated = (updated: CustomerProfile, newRole: Role) => {
    setData((prev) => {
      const next = (prev ?? []).map((item) => (item.id === updated.id ? { ...item, ...updated } : item));
      if (role && role !== newRole) return next.filter((item) => item.id !== updated.id);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Accounts directory
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Customers &amp; <span className="text-primary italic">platform accounts.</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Search people, review their booking history and adjust access when needed.
            </p>
          </div>
          <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, email or phone…"
              aria-label="Search customers"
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
          <div className="flex items-center gap-2 rounded-2xl bg-secondary/60 px-4 text-sm font-medium text-secondary-foreground">
            <Users className="size-4 text-primary" />
            {loading && !data ? "Loading…" : `${customers.length} ${customers.length === 1 ? "account" : "accounts"}`}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {ROLE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setRole(filter.value)}
              aria-pressed={role === filter.value}
              className={
                role === filter.value
                  ? "rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
                  : "rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground/75 transition hover:border-primary/30 hover:text-primary"
              }
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={6} columns={4} />
      ) : error && !data ? (
        <ErrorState title="We couldn't load customers" message={error} onRetry={reload} />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search || role ? "No accounts match your filters" : "No accounts yet"}
          description={
            search || role
              ? "Try clearing the role filter or searching with a different name or email."
              : "Registered customers will appear here as soon as they create an account."
          }
          action={
            search || role ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setRole("");
                }}
                className="h-10 rounded-full px-5"
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-[1.5rem] border border-border/80 bg-card">
          <div className="hidden grid-cols-[1.5fr_0.8fr_0.9fr_auto] gap-4 border-b border-border/70 bg-secondary/35 px-5 py-3 text-[0.64rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:grid">
            <span>Account</span>
            <span>Role</span>
            <span>Activity</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className={cn("divide-y divide-border/70 transition-opacity", loading && "opacity-60")}>
            {customers.map((customer) => (
              <li
                key={customer.id}
                className="grid gap-3 px-5 py-4 text-sm lg:grid-cols-[1.5fr_0.8fr_0.9fr_auto] lg:items-center lg:gap-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar name={customer.name} image={customer.image} className="size-11 rounded-2xl text-xs" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{customer.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{customer.email}</p>
                    <p className="truncate text-[0.68rem] text-muted-foreground">
                      {customer.phone || "No phone"} · Joined {formatDate(customer.createdAt)}
                    </p>
                  </div>
                </div>

                <div>
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-1 text-[0.66rem] font-semibold",
                      ROLE_STYLES[customer.role] ?? ROLE_STYLES.customer,
                    )}
                  >
                    {ROLE_LABELS[customer.role] ?? customer.role}
                  </span>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <CalendarCheck className="size-3.5 text-gold" /> {customer.bookingCount ?? 0} bookings
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <IndianRupee className="size-3.5 text-gold" /> {formatCurrency(customer.totalSpent ?? 0)}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewId(customer.id)}
                    className="h-9 rounded-full px-3.5 text-xs font-semibold"
                  >
                    <Eye className="size-3.5" /> View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRoleTarget(customer)}
                    className="h-9 rounded-full px-3.5 text-xs font-semibold"
                  >
                    <UserCog className="size-3.5" /> Role
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl bg-secondary/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          <span className="font-semibold text-foreground">Role safety:</span> new sign-ups always start as customers,
          and roles can only be changed here by an admin. Managers created through the Add Manager flow get business
          credentials immediately; promoting an existing account here grants dashboard access, and the server blocks
          demoting the last remaining admin.
        </p>
      </div>

      <CustomerDetailsDialog customerId={viewId} onClose={() => setViewId(null)} onChangeRole={setRoleTarget} />

      <ChangeRoleDialog
        key={roleTarget?.id ?? "closed"}
        customer={roleTarget}
        currentUserId={currentUserId}
        onClose={() => setRoleTarget(null)}
        onUpdated={handleRoleUpdated}
      />
    </div>
  );
}
