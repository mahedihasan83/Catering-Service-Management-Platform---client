import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function PageHero({
  eyebrow,
  title,
  description,
  crumbs,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  crumbs?: Array<{ label: string; href?: string }>;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border/70">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="paper-grain absolute inset-0 opacity-50" />
        <div className="absolute -top-24 right-0 size-96 rounded-full bg-gold-soft/60 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 size-80 rounded-full bg-secondary/80 blur-3xl" />
      </div>
      <div className="container-x relative pt-8 pb-14 lg:pt-10 lg:pb-20">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1.5">
                {index > 0 && <ChevronRight className="size-3.5 opacity-60" />}
                {crumb.href ? (
                  <Link href={crumb.href} className="transition hover:text-primary">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-medium text-foreground/80">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <div className="max-w-3xl">
          {eyebrow && (
            <span className="eyebrow">
              <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" />
              {eyebrow}
            </span>
          )}
          <h1 className="mt-3 text-4xl leading-[1.06] font-medium tracking-[-0.03em] text-balance text-foreground sm:text-5xl lg:text-[3.6rem]">
            {title}
          </h1>
          {description && (
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{description}</p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
