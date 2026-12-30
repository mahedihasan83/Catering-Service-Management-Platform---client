import {
  BadgeCheck,
  CalendarCheck,
  IndianRupee,
  ShieldCheck,
  Utensils,
} from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { SafeImage } from "@/components/site/safe-image";
import { SectionHeading } from "@/components/site/section-heading";
import { IMAGES, WHY_CHOOSE } from "@/lib/site-data";

const ICONS = [BadgeCheck, Utensils, IndianRupee, CalendarCheck, ShieldCheck];

export function WhyChoose() {
  return (
    <section className="py-20 lg:py-28">
      <div className="container-x grid items-start gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
        <Reveal className="lg:sticky lg:top-28">
          <SectionHeading
            eyebrow="Why CaterPro"
            title={
              <>
                Built for hosts who care about <span className="text-primary italic">the details.</span>
              </>
            }
            description="A catering booking should feel as calm as a well-run dinner service. CaterPro handles discovery, coordination and payment — so you can focus on your guests."
          />

          <div className="relative mt-9 hidden overflow-hidden rounded-[1.8rem] border-[6px] border-card bg-secondary shadow-[0_30px_60px_-35px_rgba(24,45,35,0.55)] lg:block">
            <div className="aspect-[16/10]">
              <SafeImage
                src={IMAGES.whyChoose}
                alt="Catering staff preparing a professionally served event"
              />
            </div>
            <div className="absolute bottom-4 left-4 rounded-2xl bg-card/95 px-4 py-3 shadow-lg backdrop-blur">
              <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                The CaterPro promise
              </p>
              <p className="mt-0.5 font-heading text-lg font-medium text-foreground">
                No advance. No haggling. Just great food.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="space-y-3.5">
          {WHY_CHOOSE.map((item, index) => {
            const Icon = ICONS[index] ?? BadgeCheck;
            return (
              <Reveal key={item.title} delay={index * 0.06}>
                <div className="group flex gap-5 rounded-[1.5rem] border border-border/80 bg-card p-5 transition duration-300 hover:border-primary/25 hover:shadow-[0_22px_45px_-32px_rgba(24,45,35,0.5)] sm:p-6">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-heading text-sm font-semibold text-gold italic">0{index + 1}</span>
                      <h3 className="font-heading text-xl leading-snug font-medium text-foreground">{item.title}</h3>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
