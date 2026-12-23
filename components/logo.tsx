import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("size-9 shrink-0", className)}
    >
      <rect width="40" height="40" rx="13" fill="currentColor" className="text-primary" />
      {/* Serving cloche */}
      <path
        d="M9.5 25.5C9.5 19.7 14.2 15 20 15C25.8 15 30.5 19.7 30.5 25.5H9.5Z"
        fill="#FAF6EE"
      />
      <circle cx="20" cy="12.6" r="2.1" fill="#E3A13C" />
      <rect x="8" y="26.6" width="24" height="2.2" rx="1.1" fill="#E3A13C" />
      <path
        d="M16.2 20.6C16.9 18.9 18.4 17.8 20.2 17.8"
        stroke="#1F4D3A"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  tone = "dark",
  href = "/",
  compact = false,
}: {
  className?: string;
  /** `dark` = dark text for light backgrounds, `light` = light text for dark backgrounds */
  tone?: "dark" | "light";
  href?: string | null;
  compact?: boolean;
}) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-9" />
      <span
        className={cn(
          "font-heading text-[1.45rem] leading-none font-semibold tracking-[-0.03em]",
          tone === "light" ? "text-sidebar-foreground" : "text-foreground",
        )}
      >
        Cater<span className="text-gold italic">Pro</span>
      </span>
      {!compact && <span className="sr-only">CaterPro home</span>}
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} aria-label="CaterPro — Home" className="shrink-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
      {content}
    </Link>
  );
}
