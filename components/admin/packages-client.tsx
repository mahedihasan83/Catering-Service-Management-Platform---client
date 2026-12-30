"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Edit3,
  Eye,
  EyeOff,
  Package,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { Pagination } from "@/components/dashboard/pagination";
import { EmptyState, ErrorState } from "@/components/dashboard/states";
import { SafeImage } from "@/components/site/safe-image";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { formatCurrency, getErrorMessage } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category, Package as CateringPackage } from "@/types";

import { AdminPackageEditDialog } from "./package-edit-dialog";

const PAGE_SIZE = 9;

const AVAILABILITY_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All availability" },
  { value: "available", label: "Available" },
  { value: "unavailable", label: "Unavailable" },
];

export function AdminPackagesClient() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [availability, setAvailability] = useState("");
  const [page, setPage] = useState(1);
  const [editTarget, setEditTarget] = useState<CateringPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const categoriesState = useAsyncData(() => api.categories.list(), []);
  const { data, loading, error, reload, setData } = useAsyncData(
    () =>
      api.admin.packages.list({
        search: search || undefined,
        categoryId: categoryId || undefined,
        availability: availability || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    [search, categoryId, availability, page],
  );

  const categories: Category[] = categoriesState.data ?? [];
  const packages = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const hasFilters = Boolean(search || categoryId || availability);

  const clearFilters = () => {
    setSearchInput("");
    setCategoryId("");
    setAvailability("");
    setPage(1);
  };

  const patchPackage = (id: string, patch: Partial<CateringPackage>) => {
    setData((prev) =>
      prev ? { ...prev, items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) } : prev,
    );
  };

  const handleToggleVisibility = async (pkg: CateringPackage) => {
    const nextVisible = pkg.isVisible === false;
    setTogglingId(pkg.id);
    try {
      const updated = await api.admin.packages.setVisibility(pkg.id, nextVisible);
      patchPackage(pkg.id, { ...updated, isVisible: updated?.isVisible ?? nextVisible });
      toast.success(nextVisible ? "Package is now visible" : "Package hidden from customers", {
        description: nextVisible
          ? `${pkg.name} appears in public listings again.`
          : `${pkg.name} is hidden from public listings and cannot receive new bookings.`,
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.admin.packages.remove(deleteTarget.id);
      toast.success("Package removed", { description: deleteTarget.name });
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Marketplace catalogue
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Every package, <span className="text-primary italic">under one roof.</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Search and filter menus from all catering partners, adjust visibility and step in to correct pricing,
              menus or photos when needed.
            </p>
          </div>
          <Button onClick={reload} variant="outline" disabled={loading} className="h-10 w-fit rounded-full px-4 text-sm">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1.4fr_0.8fr_0.8fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search packages, managers or descriptions…"
              aria-label="Search packages"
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
          <select
            aria-label="Filter by category"
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
            className="input-base h-11"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by availability"
            value={availability}
            onChange={(event) => {
              setAvailability(event.target.value);
              setPage(1);
            }}
            className="input-base h-11"
          >
            {AVAILABILITY_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-secondary-foreground">
            <span className="font-semibold text-foreground">{loading && !data ? "Loading…" : `${total} ${total === 1 ? "package" : "packages"}`}</span>
            {hasFilters && <span className="text-muted-foreground"> matching your filters</span>}
          </p>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 rounded-full px-3.5 text-xs">
              <X className="size-3.5" /> Clear filters
            </Button>
          )}
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-[24rem] animate-pulse rounded-[1.5rem] bg-muted/70" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="We couldn't load packages" message={error} onRetry={reload} />
      ) : packages.length === 0 ? (
        <EmptyState
          icon={Package}
          title={hasFilters ? "No packages match your filters" : "No packages on the platform yet"}
          description={
            hasFilters
              ? "Try a different search term, category or availability filter."
              : "Catering managers will publish their menus here once they create packages."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters} className="h-10 rounded-full px-5">
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className={cn("grid gap-5 transition-opacity md:grid-cols-2 xl:grid-cols-3", loading && "opacity-60")}>
            {packages.map((pkg) => {
              const isVisible = pkg.isVisible !== false;
              return (
                <article
                  key={pkg.id}
                  className="flex flex-col overflow-hidden rounded-[1.5rem] border border-border/80 bg-card transition hover:border-primary/25 hover:shadow-[0_24px_48px_-34px_rgba(24,45,35,0.5)]"
                >
                  <div className="relative h-44 w-full overflow-hidden bg-secondary">
                    <SafeImage src={pkg.image} alt={pkg.name} />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-background/92 px-2.5 py-1 text-[0.66rem] font-semibold text-primary shadow-sm backdrop-blur">
                        {pkg.category?.name ?? "Uncategorised"}
                      </span>
                      {pkg.isFeatured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[0.62rem] font-bold tracking-wide text-sidebar-primary-foreground uppercase shadow-sm">
                          <Star className="size-3 fill-current" /> Featured
                        </span>
                      )}
                    </div>
                    <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.64rem] font-semibold shadow-sm",
                          isVisible ? "bg-sidebar text-white" : "bg-foreground/80 text-background backdrop-blur",
                        )}
                      >
                        {isVisible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                        {isVisible ? "Visible" : "Hidden"}
                      </span>
                      {pkg.isAvailable === false && (
                        <span className="rounded-full bg-destructive px-2.5 py-1 text-[0.64rem] font-semibold text-white shadow-sm">
                          Unavailable
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-heading text-xl leading-snug font-medium text-foreground">{pkg.name}</h3>
                    <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                      {pkg.manager?.businessName || pkg.manager?.name || "Catering partner"}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{pkg.description}</p>

                    <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <UtensilsCrossed className="size-3.5 text-primary/70" /> {pkg.menuItems?.length ?? 0} items
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-3.5 text-primary/70" /> Min. {pkg.minGuests} guests
                      </span>
                      {pkg.avgRating ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-gold-foreground">
                          <Star className="size-3.5 fill-gold text-gold" /> {pkg.avgRating.toFixed(1)}
                        </span>
                      ) : null}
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
                        Min. total {formatCurrency(pkg.pricePerPerson * pkg.minGuests)}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-[1fr_auto_auto_auto] gap-2">
                      <Button
                        size="sm"
                        onClick={() => setEditTarget(pkg)}
                        className="h-10 rounded-full text-xs font-semibold"
                      >
                        <Edit3 className="size-3.5" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleToggleVisibility(pkg)}
                        disabled={togglingId === pkg.id}
                        aria-label={isVisible ? `Hide ${pkg.name}` : `Show ${pkg.name}`}
                        title={isVisible ? "Hide from customers" : "Make visible"}
                        className="size-10 rounded-full"
                      >
                        {isVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </Button>
                      <Button
                        render={<Link href={`/packages/${pkg.id}`} target="_blank" />}
                        variant="outline"
                        size="icon"
                        aria-label={`Open ${pkg.name} public page`}
                        title="Open public page"
                        className="size-10 rounded-full"
                      >
                        <ArrowUpRight className="size-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setDeleteTarget(pkg)}
                        aria-label={`Remove ${pkg.name}`}
                        title="Remove package"
                        className="size-10 rounded-full text-destructive hover:bg-destructive/5"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} disabled={loading} />
        </>
      )}

      <AdminPackageEditDialog
        pkg={editTarget}
        categories={categories}
        onClose={() => setEditTarget(null)}
        onUpdated={(updated) => patchPackage(updated.id, updated)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={deleteTarget ? `Remove “${deleteTarget.name}”?` : "Remove package?"}
        description="The package will be removed from the marketplace. Existing bookings keep their snapshot history, but customers will no longer be able to book it."
        confirmLabel="Remove package"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
