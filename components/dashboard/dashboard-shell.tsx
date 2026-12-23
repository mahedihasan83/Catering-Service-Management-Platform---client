"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarRange,
  ChevronDown,
  CreditCard,
  FolderTree,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { AssistantWidget } from "@/components/ai/assistant-widget";
import { Logo, LogoMark } from "@/components/logo";
import { UserAvatar } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { clearTokenCache } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { ROLE_LABELS, getErrorMessage } from "@/lib/format";
import { getDashboardPath } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

export const DASHBOARD_NAV: Record<Role, NavItem[]> = {
  customer: [
    { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/customer/packages", label: "Explore Packages", icon: Store },
    { href: "/dashboard/customer/bookings", label: "My Bookings", icon: CalendarCheck },
    { href: "/dashboard/customer/payments", label: "Payment History", icon: CreditCard },
    { href: "/dashboard/customer/wishlist", label: "Wishlist", icon: Heart },
    { href: "/dashboard/customer/profile", label: "Profile", icon: UserRound },
  ],
  manager: [
    { href: "/dashboard/manager", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/manager/packages", label: "My Packages", icon: Package },
    { href: "/dashboard/manager/bookings", label: "Booking Requests", icon: CalendarCheck },
    { href: "/dashboard/manager/events", label: "Events", icon: CalendarRange },
    { href: "/dashboard/manager/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/manager/profile", label: "Business Profile", icon: Settings },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/admin/managers", label: "Managers", icon: Building2 },
    { href: "/dashboard/admin/customers", label: "Customers", icon: Users },
    { href: "/dashboard/admin/packages", label: "Packages", icon: Package },
    { href: "/dashboard/admin/categories", label: "Categories", icon: FolderTree },
    { href: "/dashboard/admin/bookings", label: "All Bookings", icon: CalendarCheck },
    { href: "/dashboard/admin/transactions", label: "Transactions", icon: ReceiptText },
    { href: "/dashboard/admin/profile", label: "Profile", icon: UserRound },
  ],
};

export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: Role;
}

export function DashboardShell({
  user,
  children,
}: {
  user: DashboardUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = DASHBOARD_NAV[user.role] ?? DASHBOARD_NAV.customer;
  const dashboardRoot = getDashboardPath(user.role);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const currentItem =
    [...navItems].reverse().find((item) => isActive(item)) ?? navItems[0];

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      clearTokenCache();
      toast.success("You have been signed out");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-[4.5rem] shrink-0 items-center border-b border-sidebar-border/70 px-5">
        <Logo tone="light" href="/" />
      </div>

      <div className="px-5 pt-6 pb-2">
        <p className="text-[0.62rem] font-semibold tracking-[0.18em] text-sidebar-foreground/45 uppercase">
          {user.role === "customer" ? "Customer workspace" : user.role === "manager" ? "Manager workspace" : "Admin console"}
        </p>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 overflow-y-auto px-3.5 py-2">
        {navItems.map((item) => {
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_12px_24px_-14px_rgba(0,0,0,0.6)]"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
              )}
            >
              <item.icon
                className={cn(
                  "size-[1.1rem] shrink-0",
                  active ? "text-gold" : "text-sidebar-foreground/50 transition group-hover:text-gold",
                )}
              />
              {item.label}
              {active && <span className="ml-auto size-1.5 rounded-full bg-gold" aria-hidden="true" />}
            </Link>
          );
        })}
      </nav>

      <div className="p-4">
        <div className="relative overflow-hidden rounded-2xl border border-sidebar-border bg-sidebar-accent/50 p-4">
          <div className="paper-grain pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
          <div className="relative flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-gold text-sidebar-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-sidebar-foreground">Need a hand?</p>
              <p className="text-[0.68rem] text-sidebar-foreground/55">Ask the CaterPro Assistant</p>
            </div>
          </div>
          <p className="relative mt-2.5 text-[0.7rem] leading-relaxed text-sidebar-foreground/60">
            Get menu ideas and planning tips based on our live packages — look for the button in the corner.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh bg-[#f5f1e7]">
      {/* Fixed desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[17.5rem] overflow-hidden bg-sidebar text-sidebar-foreground lg:block">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
        <div className="relative h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-[85%] max-w-[18rem] gap-0 border-none bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Dashboard navigation</SheetTitle>
            <SheetDescription>Navigate your CaterPro workspace</SheetDescription>
          </SheetHeader>
          {sidebarContent}
        </SheetContent>
      </Sheet>

      <div className="lg:pl-[17.5rem]">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-[4.5rem] items-center gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open dashboard navigation"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card text-foreground transition hover:bg-secondary/60 lg:hidden"
          >
            <Menu className="size-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="hidden text-[0.65rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase sm:block">
              {ROLE_LABELS[user.role]} Dashboard
            </p>
            <h1 className="truncate font-heading text-lg leading-tight font-medium text-foreground sm:text-xl">
              {currentItem?.label ?? "Dashboard"}
            </h1>
          </div>

          <Link
            href="/packages"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 text-xs font-medium text-foreground/80 transition hover:border-primary/30 hover:text-primary md:inline-flex"
          >
            <Store className="size-3.5" /> Browse site
          </Link>

          <button
            type="button"
            aria-label="Notifications"
            onClick={() => toast.info("You're all caught up", { description: "No new notifications right now." })}
            className="relative inline-flex size-10 items-center justify-center rounded-full border border-border/80 bg-card text-foreground/70 transition hover:border-primary/30 hover:text-primary"
          >
            <Bell className="size-4" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Open account menu"
              className="group flex items-center gap-2 rounded-full border border-border/80 bg-card py-1 pr-2.5 pl-1 outline-none transition hover:border-primary/30 focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <UserAvatar name={user.name} image={user.image} className="size-8" />
              <span className="hidden max-w-28 truncate text-sm font-medium sm:inline">{user.name.split(" ")[0]}</span>
              <ChevronDown className="hidden size-4 text-muted-foreground transition-transform group-data-popup-open:rotate-180 sm:block" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-2xl p-2 shadow-xl">
              <DropdownMenuLabel className="px-2 py-2">
                <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-[#7a4d08] uppercase">
                  <ShieldCheck className="size-3" />
                  {ROLE_LABELS[user.role]}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href={dashboardRoot} />} className="rounded-xl px-2 py-2">
                <LayoutDashboard className="size-4" /> Dashboard home
              </DropdownMenuItem>
              {user.role !== "admin" && (
                <DropdownMenuItem
                  render={<Link href={`/dashboard/${user.role}/profile`} />}
                  className="rounded-xl px-2 py-2"
                >
                  <UserRound className="size-4" /> Profile settings
                </DropdownMenuItem>
              )}
              <DropdownMenuItem render={<Link href="/" />} className="rounded-xl px-2 py-2">
                <Store className="size-4" /> Back to website
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={handleLogout} className="rounded-xl px-2 py-2">
                <LogOut className="size-4" /> Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="flex flex-col items-center justify-between gap-2 px-4 pb-8 text-[0.7rem] text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5">
            <LogoMark className="size-4" /> © {new Date().getFullYear()} CaterPro
          </span>
          <span>Fixed prices · Pay after service · Verified partners</span>
        </footer>
      </div>

      <AssistantWidget />
    </div>
  );
}
