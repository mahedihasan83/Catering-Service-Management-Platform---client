"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-provider";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { clearTokenCache } from "@/lib/api";
import { authClient, useSession } from "@/lib/auth-client";
import { ROLE_LABELS, getErrorMessage } from "@/lib/format";
import { getDashboardPath } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const user = session?.user;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    clearTokenCache();
    try {
      await authClient.signOut();
      toast.success("You have been signed out");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const dashboardPath = getDashboardPath(user?.role);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-all duration-300",
        scrolled
          ? "border-border/80 bg-background/90 shadow-[0_8px_30px_-18px_rgba(24,45,35,0.35)] backdrop-blur-xl"
          : "border-transparent bg-background/70 backdrop-blur-md",
      )}
    >
      <div className="container-x flex h-[4.5rem] items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
                isActive(link.href)
                  ? "text-primary"
                  : "text-foreground/70 hover:bg-secondary/70 hover:text-foreground",
              )}
            >
              {link.label}
              {isActive(link.href) && (
                <span className="absolute inset-x-4 -bottom-0.5 h-0.5 rounded-full bg-gold" aria-hidden="true" />
              )}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          {isPending ? (
            <>
              <div className="h-9 w-20 animate-pulse rounded-full bg-muted" />
              <div className="h-9 w-24 animate-pulse rounded-full bg-muted" />
            </>
          ) : user ? (
            <>
              <Button
                render={<Link href={dashboardPath} />}
                variant="ghost"
                className="h-10 rounded-full px-4 text-sm font-medium text-foreground/80 hover:bg-secondary/70"
              >
                <LayoutDashboard className="size-4" />
                Dashboard
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Open profile menu"
                  className="group flex items-center gap-2 rounded-full border border-border/80 bg-card py-1 pr-3 pl-1 outline-none transition hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  <UserAvatar name={user.name} image={user.image} className="size-8" />
                  <span className="max-w-28 truncate text-sm font-medium">{user.name.split(" ")[0]}</span>
                  <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-popup-open:rotate-180" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-2xl p-2 shadow-xl">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="px-2 py-2">
                      <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                      <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-gold-foreground uppercase">
                        <ShieldCheck className="size-3" />
                        {ROLE_LABELS[(user.role as keyof typeof ROLE_LABELS) ?? "customer"] ?? "Customer"}
                      </span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem render={<Link href={dashboardPath} />} className="rounded-xl px-2 py-2">
                      <LayoutDashboard className="size-4" /> Dashboard
                    </DropdownMenuItem>
                    {user.role === "customer" && (
                      <>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/customer/bookings" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <CalendarCheck className="size-4" /> My Bookings
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/customer/packages" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <Package className="size-4" /> Explore Packages
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/customer/profile" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <UserRound className="size-4" /> Profile
                        </DropdownMenuItem>
                      </>
                    )}
                    {user.role === "manager" && (
                      <>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/manager/packages" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <Package className="size-4" /> Manage Packages
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/manager/bookings" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <CalendarCheck className="size-4" /> Booking Requests
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/manager/profile" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <UserRound className="size-4" /> Business Profile
                        </DropdownMenuItem>
                      </>
                    )}
                    {user.role === "admin" && (
                      <>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/admin/managers" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <Sparkles className="size-4" /> Manage Managers
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          render={<Link href="/dashboard/admin/customers" />}
                          className="rounded-xl px-2 py-2"
                        >
                          <UserRound className="size-4" /> Manage Customers
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={handleLogout}
                    className="rounded-xl px-2 py-2"
                  >
                    <LogOut className="size-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button
                render={<Link href="/login" />}
                variant="ghost"
                className="h-10 rounded-full px-5 text-sm font-medium"
              >
                Login
              </Button>
              <Button
                render={<Link href="/register" />}
                className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_10px_24px_-14px_rgba(31,77,58,0.9)] hover:bg-primary/90"
              >
                Register
              </Button>
            </>
          )}
        </div>

        {/* Mobile */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <ThemeToggle />
          {!isPending && user && (
            <Link
              href={dashboardPath}
              aria-label="Go to dashboard"
              className="rounded-full p-0.5 ring-2 ring-transparent transition hover:ring-gold/60"
            >
              <UserAvatar name={user.name} image={user.image} className="size-9" />
            </Link>
          )}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={<Button variant="ghost" size="icon" aria-label="Open navigation menu" />}
              className="size-10 rounded-full"
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-[88%] max-w-sm gap-0 border-l border-border bg-background p-0">
              <SheetHeader className="border-b border-border/70 px-5 py-4 text-left">
                <SheetTitle className="sr-only">Navigation menu</SheetTitle>
                <SheetDescription className="sr-only">Browse CaterPro pages and manage your account</SheetDescription>
                <Logo />
              </SheetHeader>

              <nav aria-label="Mobile" className="flex flex-col gap-1 px-4 py-5">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-2xl px-4 py-3 text-base font-medium transition",
                      isActive(link.href)
                        ? "bg-secondary text-primary"
                        : "text-foreground/80 hover:bg-secondary/60",
                    )}
                  >
                    {link.label}
                    {isActive(link.href) && <span className="size-1.5 rounded-full bg-gold" />}
                  </Link>
                ))}
              </nav>

              <div className="mt-auto space-y-3 border-t border-border/70 px-5 py-5">
                {user ? (
                  <>
                    <div className="flex items-center gap-3 rounded-2xl bg-secondary/70 p-3">
                      <UserAvatar name={user.name} image={user.image} className="size-10" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <Button
                      render={<Link href={dashboardPath} />}
                      onClick={() => setMobileOpen(false)}
                      className="h-11 w-full rounded-full text-sm font-semibold"
                    >
                      <LayoutDashboard className="size-4" /> Go to Dashboard
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleLogout}
                      className="h-11 w-full rounded-full text-sm font-medium text-destructive"
                    >
                      <LogOut className="size-4" /> Log out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      render={<Link href="/login" />}
                      onClick={() => setMobileOpen(false)}
                      variant="outline"
                      className="h-11 w-full rounded-full text-sm font-semibold"
                    >
                      Login
                    </Button>
                    <Button
                      render={<Link href="/register" />}
                      onClick={() => setMobileOpen(false)}
                      className="h-11 w-full rounded-full text-sm font-semibold"
                    >
                      Create an account
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
