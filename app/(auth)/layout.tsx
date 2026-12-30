import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-provider";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="paper-grain absolute inset-0 opacity-50" />
        <div className="absolute -top-32 -right-24 size-[26rem] rounded-full bg-gold-soft/60 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 size-[24rem] rounded-full bg-secondary/80 blur-3xl" />
      </div>

      <header className="container-x relative flex h-20 items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-4 py-2 text-sm font-medium text-foreground/80 transition hover:border-primary/30 hover:text-primary"
          >
            <ArrowLeft className="size-4" /> Back to home
          </Link>
        </div>
      </header>

      <main className="relative flex-1 pb-12">{children}</main>

      <footer className="container-x relative pb-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} CaterPro · Secure authentication powered by BetterAuth
      </footer>
    </div>
  );
}
