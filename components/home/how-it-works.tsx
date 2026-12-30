import { BadgeCheck, CalendarCheck, CreditCard, Search } from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import { HOW_IT_WORKS } from "@/lib/site-data";

const STEP_ICONS = [Search, CalendarCheck, BadgeCheck, CreditCard];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative border-y border-border/70 bg-secondary/40 py-20 lg:py-24">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="container-x relative">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="How CaterPro works"
            title={
              <>
                From first idea to <span className="text-primary italic">the last plate.</span>
              </>
            }
            description="Four simple steps between planning your event and enjoying it — with no advance payment and no back-and-forth calls."
          />
        </Reveal>

        <div className="relative mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          <div
            className="absolute top-[3.4rem] right-[12%] left-[12%] hidden border-t-2 border-dashed border-gold/45 lg:block"
            aria-hidden="true"
          />
          {HOW_IT_WORKS.map((item, index) => {
            const Icon = STEP_ICONS[index] ?? Search;
            return (
              <Reveal key={item.step} delay={index * 0.08}>
                <div className="group relative flex h-full flex-col rounded-[1.6rem] border border-border/80 bg-card p-6 transition duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-[0_26px_50px_-32px_rgba(24,45,35,0.5)]">
                  <div className="flex items-center justify-between">
                    <span className="relative z-10 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_12px_24px_-14px_rgba(31,77,58,0.9)] transition group-hover:bg-primary/90">
                      <Icon className="size-6" />
                    </span>
                    <span className="font-heading text-4xl leading-none font-semibold text-gold/35 italic">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-6 font-heading text-xl leading-snug font-medium text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
