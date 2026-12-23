"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Edit3,
  Package,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/dashboard/states";
import { SafeImage } from "@/components/site/safe-image";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, getErrorMessage } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Package as CateringPackage } from "@/types";

export function ManagerPackagesClient() {
  const { data, loading, error, reload, setData } = useAsyncData(() => api.manager.packages.list(), []);
  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(null);

  const packages = data ?? [];

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.manager.packages.remove(deleteTarget.id);
      setData((prev) => (prev ?? []).filter((pkg) => pkg.id !== deleteTarget.id));
      toast.success("Package removed", { description: deleteTarget.name });
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-[1.5rem] border border-border/80 bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">My packages</p>
          <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
            Your menus, <span className="text-primary italic">your signature.</span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Create and refine packages with complete menus — item names, food categories, descriptions and photos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button onClick={reload} variant="outline" disabled={loading} className="h-11 rounded-full px-4 text-sm">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>
          <Button
            render={<Link href="/dashboard/manager/packages/new" />}
            className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
          >
            <Plus className="size-4" /> Add package
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-96 animate-pulse rounded-[1.5rem] bg-muted/70" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="We couldn't load your packages" message={error} onRetry={reload} />
      ) : packages.length === 0 ? (
        <EmptyState
          icon={Package}
          title="You haven't created a package yet"
          description="Publish your first catering package with a fixed per-person price, full menu and photos so customers can start booking."
          action={
            <Button render={<Link href="/dashboard/manager/packages/new" />} className="h-11 rounded-full px-6">
              <Plus className="size-4" /> Create your first package
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => (
            <article
              key={pkg.id}
              className="flex flex-col overflow-hidden rounded-[1.5rem] border border-border/80 bg-card transition hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_24px_48px_-34px_rgba(24,45,35,0.55)]"
            >
              <div className="relative h-44 w-full overflow-hidden bg-secondary">
                <SafeImage src={pkg.image} alt={pkg.name} />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-background/92 px-2.5 py-1 text-[0.66rem] font-semibold text-primary shadow-sm backdrop-blur">
                    {pkg.category?.name ?? "Catering"}
                  </span>
                  {pkg.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[0.62rem] font-bold tracking-wide text-sidebar-primary-foreground uppercase shadow-sm">
                      <Star className="size-3 fill-current" /> Featured
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    "absolute top-3 right-3 rounded-full px-2.5 py-1 text-[0.66rem] font-semibold shadow-sm",
                    pkg.isAvailable === false
                      ? "bg-destructive text-white"
                      : "bg-[#14532d] text-white",
                  )}
                >
                  {pkg.isAvailable === false ? "Unavailable" : "Available"}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-heading text-xl leading-snug font-medium text-foreground">{pkg.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{pkg.description}</p>

                <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <UtensilsCrossed className="size-3.5 text-primary/70" /> {pkg.menuItems?.length ?? 0} menu items
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-3.5 text-primary/70" /> Min. {pkg.minGuests} guests
                  </span>
                </div>

                <div className="mt-4 flex items-end justify-between border-t border-border/70 pt-4">
                  <div>
                    <p className="text-[0.62rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Per person
                    </p>
                    <p className="mt-0.5 font-heading text-2xl leading-none font-semibold text-foreground">
                      {formatCurrency(pkg.pricePerPerson)}
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.66rem] font-medium text-secondary-foreground">
                    {pkg.avgRating ? `★ ${pkg.avgRating.toFixed(1)}` : "New"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-2">
                  <Button
                    render={<Link href={`/dashboard/manager/packages/${pkg.id}/edit`} />}
                    className="h-10 rounded-full text-sm font-semibold"
                  >
                    <Edit3 className="size-3.5" /> Edit package
                  </Button>
                  <Button
                    render={<Link href={`/packages/${pkg.id}`} target="_blank" />}
                    variant="outline"
                    size="icon"
                    aria-label={`View ${pkg.name} on the public site`}
                    className="size-10 rounded-full"
                  >
                    <ArrowUpRight className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Delete ${pkg.name}`}
                    onClick={() => setDeleteTarget(pkg)}
                    className="size-10 rounded-full text-destructive hover:bg-destructive/5"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={deleteTarget ? `Remove “${deleteTarget.name}”?` : "Remove package?"}
        description="Existing bookings keep their package snapshot, but customers will no longer be able to book this package. This action may be reversible only by our admin team."
        confirmLabel="Remove package"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
