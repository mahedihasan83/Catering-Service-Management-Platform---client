import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChefHat } from "lucide-react";

import { ContactForm, ContactInfoCards } from "@/components/site/contact-form";
import { PageHero } from "@/components/site/page-hero";
import { Reveal } from "@/components/site/reveal";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the CaterPro team for booking support, payment questions or to apply as a catering partner.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  const isPartner = topic === "partner";

  return (
    <>
      <PageHero
        eyebrow="Contact us"
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        title={
          <>
            Let&apos;s talk about <span className="text-primary italic">your next event.</span>
          </>
        }
        description={
          isPartner
            ? "Interested in becoming a verified Catering Partner? Tell us about your kitchen and our admin team will review your application."
            : "Questions about a booking, a payment or a package? Send us a message and a real person from our team will reply."
        }
      />

      <section className="py-14 lg:py-20">
        <div className="container-x grid items-start gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <Reveal>
            <ContactInfoCards />

            <div className="mt-5 rounded-[1.5rem] border border-border/80 bg-secondary/50 p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <ChefHat className="size-4" />
                </span>
                <p className="font-heading text-lg font-medium text-foreground">Thinking of partnering with us?</p>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Catering Manager accounts are issued only after admin approval. Choose{" "}
                <span className="font-medium text-foreground">“Catering partner application”</span> in the form and
                share your business details. If you already have an approved account,{" "}
                <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
                  sign in here
                </Link>
                .
              </p>
              <Link
                href="/about#partners"
                className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Read how approval works <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <ContactForm defaultTopic={isPartner ? "partner" : undefined} />
          </Reveal>
        </div>
      </section>
    </>
  );
}
