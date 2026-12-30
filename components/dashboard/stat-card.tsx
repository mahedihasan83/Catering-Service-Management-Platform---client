"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "pine",
  loading,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "pine" | "gold" | "cream" | "terracotta";
  loading?: boolean;
  className?: string;
}) {
  const toneStyles: Record<string, string> = {
    pine: "bg-primary text-primary-foreground",
    gold: "bg-gold text-sidebar-primary-foreground",
    cream: "bg-secondary text-primary",
    terracotta: "bg-terracotta/12 text-terracotta",
  };

  if (loading) {
    return (
      <div className={cn("rounded-[1.4rem] border border-border/80 bg-card p-5", className)}>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2.5">
            <div className="h-3 w-24 animate-pulse rounded-full bg-muted" />
            <div className="h-8 w-28 animate-pulse rounded-full bg-muted" />
            <div className="h-3 w-32 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="size-11 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-[1.4rem] border border-border/80 bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_22px_45px_-32px_rgba(24,45,35,0.5)]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
          <p className="mt-2 font-heading text-[1.9rem] leading-none font-semibold tracking-[-0.02em] text-foreground">
            {value}
          </p>
          {hint && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
        </div>
        {Icon && (
          <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl", toneStyles[tone])}>
            <Icon className="size-5" />
          </span>
        )}
      </div>
    </div>
  );
}
