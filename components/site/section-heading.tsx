import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow && (
        <span className={cn("eyebrow", align === "center" && "justify-center")}>
          <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" />
          {eyebrow}
        </span>
      )}
      <h2 className="mt-3 text-3xl leading-[1.12] font-medium text-balance text-foreground sm:text-4xl lg:text-[2.7rem]">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-[1.05rem]">{description}</p>
      )}
    </div>
  );
}
