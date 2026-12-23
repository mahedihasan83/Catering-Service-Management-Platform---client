import { FeaturedPackages } from "@/components/home/featured-packages";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { PartnerCta } from "@/components/home/partner-cta";
import { PopularCategories } from "@/components/home/popular-categories";
import { Testimonials } from "@/components/home/testimonials";
import { WhyChoose } from "@/components/home/why-choose";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedPackages />
      <HowItWorks />
      <PopularCategories />
      <WhyChoose />
      <Testimonials />
      <PartnerCta />
    </>
  );
}
