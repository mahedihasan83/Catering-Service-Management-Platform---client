import { BadgeCheck, CalendarCheck, ShieldCheck } from "lucide-react";

import { SafeImage } from "@/components/site/safe-image";
import { IMAGES } from "@/lib/site-data";

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.1 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.37l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.63l4.01 3.09C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

export function AuthShell({
  children,
  heading,
  eyebrow,
  description,
}: {
  children: React.ReactNode;
  heading: React.ReactNode;
  eyebrow: string;
  description: React.ReactNode;
}) {
  return (
    <div className="container-x grid max-w-6xl items-stretch gap-8 py-6 lg:grid-cols-[0.96fr_1.04fr] lg:gap-12 lg:py-10">
      {/* Visual panel */}
      <div className="relative hidden overflow-hidden rounded-[2rem] bg-sidebar p-9 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <SafeImage
          src={IMAGES.heroMain}
          alt="Elegant catering spread"
          className="absolute inset-0"
          imgClassName="opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0e241b]/80 via-[#0e241b]/70 to-[#0e241b]/95" />
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[0.68rem] font-semibold tracking-[0.16em] text-gold uppercase backdrop-blur">
            The CaterPro table
          </span>
          <h2 className="mt-7 max-w-sm font-heading text-4xl leading-[1.08] font-medium text-white">
            Every great event starts with a{" "}
            <span className="text-gold italic">well-set table.</span>
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
            One account to discover curated catering packages, manage your bookings and pay securely after your
            event is served.
          </p>
        </div>

        <div className="relative mt-10 space-y-3.5 rounded-[1.5rem] border border-white/12 bg-white/8 p-5 backdrop-blur">
          {[
            { icon: BadgeCheck, title: "Verified partners only", text: "Every catering business is reviewed by our admin team." },
            { icon: CalendarCheck, title: "Organised event tracking", text: "Follow your booking from request to completed service." },
            { icon: ShieldCheck, title: "Pay after service", text: "No advance payment. Full secure payment once the event is done." },
          ].map((item) => (
            <div key={item.title} className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold">
                <item.icon className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="text-xs leading-relaxed text-white/60">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Form panel */}
      <div className="mx-auto flex w-full max-w-lg flex-col justify-center rounded-[2rem] border border-border/80 bg-card p-6 shadow-[0_30px_70px_-45px_rgba(24,45,35,0.55)] sm:p-9">
        <span className="eyebrow">
          <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" />
          {eyebrow}
        </span>
        <h1 className="mt-3 font-heading text-3xl leading-[1.1] font-medium tracking-[-0.02em] text-foreground sm:text-[2.35rem]">
          {heading}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
        <div className="mt-7">{children}</div>
      </div>
    </div>
  );
}

export function AuthError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm leading-relaxed font-medium text-destructive"
    >
      {message}
    </div>
  );
}
