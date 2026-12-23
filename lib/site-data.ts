// Shared marketing imagery & lightweight content for static sections.
// Everything data-driven (packages, categories, testimonials) is loaded from the API.

export const IMAGES = {
  heroMain:
    "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1200&q=80",
  heroSecondary:
    "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=700&q=80",
  whyChoose:
    "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=80",
  ctaBackground:
    "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1600&q=80",
} as const;

const CATEGORY_IMAGES: Array<{ keywords: string[]; image: string }> = [
  {
    keywords: ["wedding", "bride", "groom"],
    image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["corporate", "business", "conference", "office"],
    image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["birthday", "cake", "anniversary"],
    image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["outdoor", "garden", "bbq", "barbecue", "picnic"],
    image: "https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["family", "gathering", "home", "dinner"],
    image: "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["holiday", "festive", "eid", "party"],
    image: "https://images.unsplash.com/photo-1533777324565-a040eb52facd?auto=format&fit=crop&w=800&q=80",
  },
];

const DEFAULT_CATEGORY_IMAGE =
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80";

export function getCategoryImage(name?: string, image?: string | null): string {
  if (image) return image;
  const lower = (name ?? "").toLowerCase();
  const match = CATEGORY_IMAGES.find((entry) => entry.keywords.some((keyword) => lower.includes(keyword)));
  return match?.image ?? DEFAULT_CATEGORY_IMAGE;
}

export const WHY_CHOOSE = [
  {
    title: "Verified Catering Partners",
    description:
      "Every catering manager is reviewed and approved by our admin team before their packages go live on CaterPro.",
  },
  {
    title: "Flexible Catering Packages",
    description:
      "From intimate family dinners to 1,000-guest weddings, choose a curated package and tell the kitchen what you need.",
  },
  {
    title: "Transparent Pricing",
    description:
      "Every package shows a fixed price per person. Your total is calculated automatically — no hidden charges, no haggling.",
  },
  {
    title: "Easy Booking Management",
    description:
      "Submit requests, track preparation and event progress, and keep every update in one organised dashboard.",
  },
  {
    title: "Secure Online Payments",
    description:
      "Pay the full amount only after your event is served, through a verified payment gateway with server-side checks.",
  },
];

export const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Explore catering packages",
    description: "Browse verified menus with fixed per-person pricing, photos and complete dish lists.",
  },
  {
    step: "02",
    title: "Submit your event requirements",
    description: "Share your date, venue, guest count and any special instructions with the catering manager.",
  },
  {
    step: "03",
    title: "Get your booking confirmed",
    description: "The manager reviews availability and accepts your request. No advance payment is needed.",
  },
  {
    step: "04",
    title: "Enjoy the event, pay after",
    description: "Once the service is completed, pay the full amount securely from your dashboard.",
  },
];
