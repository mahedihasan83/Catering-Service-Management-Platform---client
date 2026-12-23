import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  Home,
  LayoutDashboard,
  LogIn,
  Mail,
  ShieldAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getDashboardPath, getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Access Restricted",
  robots: { index: false, follow: false },
};

export default async function UnauthorizedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const [{ reason }, session] = await Promise.all([searchParams, getServerSession()]);
  const inactiveManager = reason === "inactive";
  const user = session?.user as { role?: string; name?: string; email?: string } | undefined;
  const dashboardHref = user?.role ? getDashboardPath(user.role) : "/login";

  return (
    <div className="container-x flex min-h-[70vh] items-center justify-center py-16 sm:py-24">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-[1.75rem] border border-border/80 bg-card shadow-[0_34px_70px_-50px_rgba(24,45,35,0.55)]">
        <div className="grid md:grid-cols-[0.42fr_0.58fr]">
          {/* Visual panel */}
          <div className="relative flex min-h-52 flex-col justify-between overflow-hidden bg-sidebar p-7 text-sidebar-foreground md:min-h-full">
            <div className="paper-grain pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
            <div className="pointer-events-none absolute -top-16 -left-12 size-56 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-16 -bottom-16 size-56 rounded-full bg-terracotta/25 blur-3xl" aria-hidden="true" />

            <div className="relative">
              <span className="inline-flex size-16 items-center justify-center rounded-[1.3rem] bg-gold text-sidebar-primary-foreground shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)]">
                {inactiveManager ? <Building2 className="size-8" /> : <ShieldAlert className="size-8" />}
              </span>
              <p className="mt-6 text-[0.64rem] font-semibold tracking-[0.2em] text-gold uppercase">
                {inactiveManager ? "Partner account paused" : "Restricted area"}
              </p>
              <p className="mt-2 font-heading text-4xl leading-none font-medium">
                {inactiveManager ? "403" : "401"}
                <span className="text-gold">.</span>
              </p>
              <p className="mt-3 font-heading text-xl leading-snug font-medium text-sidebar-foreground/90">
                {inactiveManager
                  ? "Your kitchen is taking a pause."
                  : "This door isn't meant for your role."}
              </p>
            </div>

            <div className="relative mt-8 hidden items-center gap-2 text-[0.7rem] text-sidebar-foreground/60 md:flex">
              <Clock className="size-3.5 text-gold" />
              {inactiveManager ? "Access is restored as soon as an admin reactivates you." : "Role-based access keeps every workspace safe."}
            </div>
          </div>

          {/* Content */}
          <div className="p-7 sm:p-9">
            <p className="eyebrow text-primary">
              <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" />
              {inactiveManager ? "Account deactivated" : "Permission needed"}
            </p>
            <h1 className="mt-3 font-heading text-3xl leading-tight font-medium text-foreground sm:text-[2.1rem]">
              {inactiveManager ? (
                <>
                  Your manager account has been <span className="text-primary italic">deactivated.</span>
                </>
              ) : (
                <>
                  You don&apos;t have access to <span className="text-primary italic">this workspace.</span>
                </>
              )}
            </h1>

            {inactiveManager ? (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  An administrator has temporarily paused your catering manager account. While deactivated you can&apos;t
                  publish packages, receive booking requests or update events. Your existing bookings and payment records
                  remain safe.
                </p>
                <p>
                  If you believe this was a mistake, reach out to the CaterPro admin team and they can reactivate your
                  account in a moment.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  {user
                    ? `You're signed in as ${user.name ?? "a CaterPro user"}, but this page belongs to a different role's workspace.`
                    : "You need to be signed in with the right account to open this page."}{" "}
                  Each dashboard — customer, manager and admin — is protected separately.
                </p>
                <p>
                  Head back to your own dashboard, or sign in with the account that has permission.
                </p>
              </div>
            )}

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {user && !inactiveManager ? (
                <Button
                  render={<Link href={dashboardHref} />}
                  className="h-12 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
                >
                  <LayoutDashboard className="size-4" /> Go to my dashboard
                </Button>
              ) : (
                <Button
                  render={<Link href="/login" />}
                  className="h-12 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
                >
                  <LogIn className="size-4" /> {user ? "Sign in with another account" : "Sign in"}
                </Button>
              )}
              <Button render={<Link href="/" />} variant="outline" className="h-12 rounded-full px-6 text-sm font-semibold">
                <Home className="size-4" /> Back to home
              </Button>
            </div>

            <div className="mt-7 border-t border-border/70 pt-5">
              <p className="text-[0.64rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Need a hand?
              </p>
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <Link href="/contact" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                  <Mail className="size-4" /> Contact the team <ArrowRight className="size-3.5" />
                </Link>
                <Link href="/packages" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                  Explore packages <ArrowRight className="size-3.5" />
                </Link>
                {user && (
                  <Link href="/" className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-primary">
                    <ArrowLeft className="size-3.5" /> Home
                  </Link>
                )}
              </div>
              {user?.email && inactiveManager && (
                <p className="mt-3 rounded-2xl bg-secondary/45 px-4 py-3 text-xs text-muted-foreground">
                  Signed in as <span className="font-semibold text-foreground">{user.email}</span>. Mention this email when
                  you contact the admin team.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
