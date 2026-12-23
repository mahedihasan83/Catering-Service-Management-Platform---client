"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[caterpro] Dashboard error:", error);
  }, [error]);

  return (
    <div className="rounded-[1.6rem] border border-destructive/25 bg-card px-6 py-12 text-center shadow-[0_30px_60px_-46px_rgba(24,45,35,0.4)] sm:px-10">
      <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangle className="size-8" />
      </span>
      <p className="eyebrow mt-6 justify-center text-destructive">
        <span className="inline-block h-px w-6 bg-destructive/40" aria-hidden="true" /> Workspace interrupted
      </p>
      <h1 className="mt-3 font-heading text-3xl leading-tight font-medium text-foreground">
        Something went wrong in your dashboard
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        This section hit an unexpected error. Your bookings, packages and payments are safe — try reloading the view.
      </p>
      {error.digest && (
        <p className="mx-auto mt-4 w-fit rounded-full bg-secondary px-3.5 py-1 font-mono text-[0.68rem] text-muted-foreground">
          Reference: {error.digest}
        </p>
      )}
      <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
        <Button
          onClick={reset}
          className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
        >
          <RefreshCw className="size-4" /> Reload this view
        </Button>
        <Button render={<Link href="/" />} variant="outline" className="h-11 rounded-full px-6 text-sm font-semibold">
          <Home className="size-4" /> Back to home
        </Button>
      </div>
    </div>
  );
}
