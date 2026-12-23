"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  total,
  onChange,
  disabled,
}: {
  page: number;
  totalPages: number;
  total?: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {
  if (totalPages <= 1) return null;

  const pages: Array<number | "ellipsis"> = [];
  if (totalPages <= 6) {
    for (let index = 1; index <= totalPages; index += 1) pages.push(index);
  } else {
    pages.push(1);
    if (page > 3) pages.push("ellipsis");
    for (let index = Math.max(2, page - 1); index <= Math.min(totalPages - 1, page + 1); index += 1) pages.push(index);
    if (page < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
  }

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
      <p className="text-xs text-muted-foreground">
        Page <span className="font-semibold text-foreground">{page}</span> of{" "}
        <span className="font-semibold text-foreground">{totalPages}</span>
        {typeof total === "number" && (
          <>
            {" "}
            · <span className="font-semibold text-foreground">{total}</span> total
          </>
        )}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={disabled || page <= 1}
          className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition hover:border-primary/40 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" /> Previous
        </button>
        {pages.map((item, index) =>
          item === "ellipsis" ? (
            <span key={`e-${index}`} className="px-1 text-xs text-muted-foreground">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onChange(item)}
              disabled={disabled}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "size-9 rounded-full text-xs font-semibold transition",
                item === page
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:border-primary/40",
              )}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={disabled || page >= totalPages}
          className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition hover:border-primary/40 disabled:pointer-events-none disabled:opacity-40"
        >
          Next <ChevronRight className="size-3.5" />
        </button>
      </div>
    </nav>
  );
}
