import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-border bg-card/70 px-6 py-14 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
        <Icon className="size-5" />
      </span>
      <h3 className="mt-4 font-heading text-xl font-medium text-foreground">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  title = "Something went wrong",
  className,
}: {
  message?: string | null;
  onRetry?: () => void;
  title?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-destructive/30 bg-destructive/[0.03] px-6 py-12 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangle className="size-5" />
      </span>
      <h3 className="mt-4 font-heading text-xl font-medium text-foreground">{title}</h3>
      {message && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{message}</p>}
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="mt-5 h-10 rounded-full px-5">
          <RefreshCw className="size-4" /> Try again
        </Button>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-[1.4rem] border border-border/80 bg-card">
      <div className="h-11 border-b border-border/70 bg-secondary/40" />
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex items-center gap-4 border-b border-border/60 px-5 py-4 last:border-b-0">
          {Array.from({ length: columns }).map((__, colIndex) => (
            <div
              key={colIndex}
              className="h-4 animate-pulse rounded-full bg-muted"
              style={{ width: colIndex === 0 ? "22%" : `${Math.max(12, 60 / columns)}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return <div className={cn("h-32 animate-pulse rounded-[1.4rem] bg-muted/70", className)} />;
}
