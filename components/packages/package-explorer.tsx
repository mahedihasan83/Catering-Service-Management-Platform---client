"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PackageCard, PackageGridSkeleton } from "@/components/site/package-card";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatCurrency, getErrorMessage } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Package, PackageQuery } from "@/types";

const PAGE_SIZE = 9;

const SORT_OPTIONS: Array<{ value: NonNullable<PackageQuery["sort"]>; label: string }> = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popular", label: "Most popular" },
];

function toNumber(value: string | null): number | undefined {
  if (value === null || value === "") return undefined;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

export function PackageExplorer() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user;

  const urlQ = searchParams.get("q") ?? "";
  const urlCategory = searchParams.get("categoryId") ?? "";
  const urlMin = searchParams.get("minPrice") ?? "";
  const urlMax = searchParams.get("maxPrice") ?? "";
  const urlSort = searchParams.get("sort") ?? "newest";
  const urlPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [searchInput, setSearchInput] = useState(urlQ);
  const [debouncedSearch, setDebouncedSearch] = useState(urlQ);
  const [minInput, setMinInput] = useState(urlMin);
  const [maxInput, setMaxInput] = useState(urlMax);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistBusy, setWishlistBusy] = useState<string | null>(null);

  useEffect(() => setSearchInput(urlQ), [urlQ]);
  useEffect(() => {
    setMinInput(urlMin);
    setMaxInput(urlMax);
  }, [urlMin, urlMax]);

  // Keep an up-to-date copy of the intended query string so multiple filter
  // changes made while Next.js is still navigating cannot overwrite each other
  // with a stale `searchParams` snapshot.
  const currentSearchString = searchParams.toString();
  const paramsRef = useRef<URLSearchParams | null>(null);
  const lastRequestedRef = useRef<string | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      paramsRef.current = null;
      lastRequestedRef.current = null;
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    // Our own navigation is still in flight (or an intermediate URL from it
    // arrived) — keep the accumulator ref, it already has the newest filters.
    if (lastRequestedRef.current !== null) {
      if (currentSearchString === lastRequestedRef.current) {
        lastRequestedRef.current = null;
      }
      return;
    }
    if ((paramsRef.current?.toString() ?? "") !== currentSearchString) {
      paramsRef.current = new URLSearchParams(currentSearchString);
    }
  }, [currentSearchString]);

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const base = paramsRef.current ?? new URLSearchParams(searchParams.toString());
    const params = new URLSearchParams(base.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    if (resetPage) params.delete("page");
    const qs = params.toString();
    paramsRef.current = new URLSearchParams(params.toString());
    lastRequestedRef.current = qs;
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // While clearing filters, ignore the debounced sync effects so they cannot
  // re-apply stale URL params after `clearFilters()` navigates to the clean URL.
  const clearingRef = useRef(false);

  useEffect(() => {
    if (clearingRef.current && !urlQ && !urlCategory && !urlMin && !urlMax && urlSort === "newest" && urlPage === 1) {
      clearingRef.current = false;
    }
  }, [urlQ, urlCategory, urlMin, urlMax, urlSort, urlPage]);

  // Debounced search → URL
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 380);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (clearingRef.current) return;
    if (debouncedSearch !== urlQ) {
      updateParams({ q: debouncedSearch || null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Debounced price range → URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (clearingRef.current) return;
      const normalizedMin = minInput.trim() === "" ? "" : String(Math.max(0, Number(minInput) || 0));
      const normalizedMax = maxInput.trim() === "" ? "" : String(Math.max(0, Number(maxInput) || 0));
      if (normalizedMin !== urlMin || normalizedMax !== urlMax) {
        updateParams({ minPrice: normalizedMin || null, maxPrice: normalizedMax || null });
      }
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minInput, maxInput]);

  const { data: categoryData } = useAsyncData(() => api.categories.list(), []);
  const categories = categoryData ?? [];

  const query: PackageQuery = useMemo(
    () => ({
      search: urlQ || undefined,
      categoryId: urlCategory || undefined,
      minPrice: toNumber(urlMin),
      maxPrice: toNumber(urlMax),
      sort: (SORT_OPTIONS.find((option) => option.value === urlSort)?.value ?? "newest") as PackageQuery["sort"],
      page: urlPage,
      limit: PAGE_SIZE,
    }),
    [urlQ, urlCategory, urlMin, urlMax, urlSort, urlPage],
  );

  const queryKey = JSON.stringify(query);
  const { data, loading, error, reload } = useAsyncData(() => api.packages.list(query), [queryKey]);

  // Wishlist (customers only)
  useEffect(() => {
    if (user?.role !== "customer") {
      setWishlistIds([]);
      return;
    }
    let active = true;
    api.customer
      .wishlist()
      .then((items) => {
        if (active) setWishlistIds(items.map((pkg) => pkg.id));
      })
      .catch(() => {
        /* Wishlist is optional — ignore failures on the public explorer */
      });
    return () => {
      active = false;
    };
  }, [user?.role, user?.id]);

  const handleToggleWishlist = async (pkg: Package) => {
    if (!user || user.role !== "customer") {
      toast.info("Sign in as a customer to save packages to your wishlist.");
      return;
    }
    if (wishlistBusy) return;
    setWishlistBusy(pkg.id);
    try {
      const result = await api.customer.toggleWishlist(pkg.id);
      setWishlistIds((prev) =>
        result.wishlisted ? Array.from(new Set([...prev, pkg.id])) : prev.filter((id) => id !== pkg.id),
      );
      toast.success(result.wishlisted ? "Saved to your wishlist" : "Removed from your wishlist", {
        description: pkg.name,
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setWishlistBusy(null);
    }
  };

  const packages = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = data?.page ?? urlPage;

  const hasFilters = Boolean(urlQ || urlCategory || urlMin || urlMax || (urlSort && urlSort !== "newest"));

  const clearFilters = () => {
    clearingRef.current = true;
    paramsRef.current = new URLSearchParams();
    lastRequestedRef.current = "";
    setSearchInput("");
    setDebouncedSearch("");
    setMinInput("");
    setMaxInput("");
    router.replace(pathname, { scroll: false });
  };

  const activeChips: Array<{ label: string; onRemove: () => void }> = [];
  if (urlQ) activeChips.push({ label: `“${urlQ}”`, onRemove: () => setSearchInput("") });
  if (urlCategory) {
    const name = categories.find((category) => category.id === urlCategory)?.name ?? "Selected category";
    activeChips.push({ label: name, onRemove: () => updateParams({ categoryId: null }) });
  }
  if (urlMin) activeChips.push({ label: `Min ${formatCurrency(Number(urlMin))}`, onRemove: () => setMinInput("") });
  if (urlMax) activeChips.push({ label: `Max ${formatCurrency(Number(urlMax))}`, onRemove: () => setMaxInput("") });
  if (urlSort && urlSort !== "newest") {
    activeChips.push({
      label: SORT_OPTIONS.find((option) => option.value === urlSort)?.label ?? urlSort,
      onRemove: () => updateParams({ sort: null }),
    });
  }

  const pageNumbers = useMemo(() => {
    const pages: Array<number | "ellipsis"> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (currentPage > 3) pages.push("ellipsis");
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i += 1) pages.push(i);
    if (currentPage < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }, [totalPages, currentPage]);

  const goToPage = (page: number) => {
    updateParams({ page: page > 1 ? String(page) : null }, false);
    window.setTimeout(() => {
      document.getElementById("package-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  return (
    <div id="package-results" className="container-x scroll-mt-24 py-10 lg:py-14">
      {/* Filter panel */}
      <div className="rounded-[1.75rem] border border-border/80 bg-card p-4 shadow-[0_18px_45px_-35px_rgba(24,45,35,0.55)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <SlidersHorizontal className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">Find your package</p>
              <p className="text-xs text-muted-foreground">Search, filter and sort live results from our partners.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="rounded-full bg-secondary px-3 py-1.5 font-medium text-secondary-foreground">
              {loading && !data ? "Loading…" : `${total} ${total === 1 ? "package" : "packages"}`}
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 lg:grid-cols-12">
          {/* Search */}
          <div className="lg:col-span-5">
            <label htmlFor="package-search" className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Search packages
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="package-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by package name, e.g. Royal Wedding…"
                className="input-base h-11 pr-10 pl-10"
                autoComplete="off"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchInput("")}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>

          {/* Category */}
          <div className="lg:col-span-3">
            <label htmlFor="package-category" className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Catering category
            </label>
            <div className="relative">
              <select
                id="package-category"
                value={urlCategory}
                onChange={(event) => updateParams({ categoryId: event.target.value || null })}
                className="input-base h-11 appearance-none pr-9"
              >
                <option value="">All categories</option>
                {urlCategory && !categories.some((category) => category.id === urlCategory) && (
                  <option value={urlCategory}>Selected category</option>
                )}
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          {/* Sort */}
          <div className="lg:col-span-4">
            <label htmlFor="package-sort" className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Sort by
            </label>
            <div className="relative">
              <select
                id="package-sort"
                value={urlSort}
                onChange={(event) => updateParams({ sort: event.target.value === "newest" ? null : event.target.value })}
                className="input-base h-11 appearance-none pr-9"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          {/* Price range */}
          <div className="lg:col-span-8">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Price range (BDT per person)
            </span>
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 sm:max-w-48">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
                  ৳
                </span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  inputMode="numeric"
                  value={minInput}
                  onChange={(event) => setMinInput(event.target.value)}
                  placeholder="Min"
                  aria-label="Minimum price per person"
                  className="input-base h-11 pl-8"
                />
              </div>
              <span className="text-sm text-muted-foreground">to</span>
              <div className="relative flex-1 sm:max-w-48">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
                  ৳
                </span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  inputMode="numeric"
                  value={maxInput}
                  onChange={(event) => setMaxInput(event.target.value)}
                  placeholder="Max"
                  aria-label="Maximum price per person"
                  className="input-base h-11 pl-8"
                />
              </div>
              <span className="hidden text-xs text-muted-foreground sm:inline">Fixed, per-person pricing</span>
            </div>
          </div>

          <div className="flex items-end lg:col-span-4 lg:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="h-11 w-full rounded-full px-5 text-sm font-medium sm:w-auto"
            >
              <RefreshCw className="size-4" /> Clear all filters
            </Button>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
            <span className="text-xs font-medium text-muted-foreground">Active:</span>
            {activeChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground transition hover:bg-secondary/70"
              >
                {chip.label}
                <X className="size-3" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="mt-8">
        {loading && !data ? (
          <PackageGridSkeleton count={6} />
        ) : error && !data ? (
          <div className="flex flex-col items-center rounded-[1.75rem] border border-dashed border-border bg-card/70 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <UtensilsCrossed className="size-5" />
            </span>
            <h2 className="mt-4 font-heading text-2xl font-medium">We couldn&apos;t load the packages</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
            <Button onClick={reload} className="mt-6 h-10 rounded-full px-5">
              <RefreshCw className="size-4" /> Try again
            </Button>
          </div>
        ) : packages.length === 0 ? (
          <div className="flex flex-col items-center rounded-[1.75rem] border border-dashed border-border bg-card/70 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground">
              <Search className="size-5" />
            </span>
            <h2 className="mt-4 font-heading text-2xl font-medium">
              {hasFilters ? "No packages match those filters" : "No catering packages yet"}
            </h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search, widening the price range, or clearing a filter to see more menus."
                : "Our catering partners are still publishing their menus. Please check back soon."}
            </p>
            {hasFilters && (
              <Button onClick={clearFilters} variant="outline" className="mt-6 h-10 rounded-full px-5">
                <RefreshCw className="size-4" /> Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              <p>
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, total)}
                </span>{" "}
                of <span className="font-semibold text-foreground">{total}</span> packages
              </p>
              {loading && (
                <span className="inline-flex items-center gap-2 text-xs font-medium text-primary">
                  <span className="size-3.5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
                  Updating results…
                </span>
              )}
            </div>

            <div
              className={cn(
                "grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3",
                loading && "pointer-events-none opacity-55",
              )}
              aria-busy={loading}
            >
              {packages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  wishlisted={wishlistIds.includes(pkg.id)}
                  onToggleWishlist={handleToggleWishlist}
                  className="h-full"
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav aria-label="Package pagination" className="mt-12 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1 || loading}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:border-primary/40 hover:bg-secondary/50 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" /> Previous
                </button>
                {pageNumbers.map((page, index) =>
                  page === "ellipsis" ? (
                    <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-muted-foreground">
                      …
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      onClick={() => goToPage(page)}
                      disabled={loading}
                      aria-current={page === currentPage ? "page" : undefined}
                      className={cn(
                        "size-10 rounded-full text-sm font-semibold transition disabled:opacity-60",
                        page === currentPage
                          ? "bg-primary text-primary-foreground shadow-[0_10px_20px_-12px_rgba(31,77,58,0.9)]"
                          : "border border-border bg-card text-foreground hover:border-primary/40 hover:bg-secondary/50",
                      )}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:border-primary/40 hover:bg-secondary/50 disabled:pointer-events-none disabled:opacity-40"
                >
                  Next <ChevronRight className="size-4" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ChevronDown({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
