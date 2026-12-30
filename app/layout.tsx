import type { Metadata, Viewport } from "next";
import { Fraunces, Geist_Mono, Manrope } from "next/font/google";

import "./globals.css";
import { ThemeProvider, ThemedToaster } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz", "SOFT"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "CaterPro — Catering, thoughtfully served",
    template: "%s · CaterPro",
  },
  description:
    "CaterPro connects you with verified catering businesses. Discover curated catering packages, request bookings for your events, and pay securely after the service is delivered.",
  keywords: ["catering", "catering packages", "event catering", "wedding catering", "CaterPro", "Bangladesh catering"],
  openGraph: {
    title: "CaterPro — Catering, thoughtfully served",
    description:
      "Discover curated catering packages, submit event requests and manage every booking in one place.",
    type: "website",
    siteName: "CaterPro",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1f4d3a" },
    { media: "(prefers-color-scheme: dark)", color: "#12211c" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={cn("antialiased", manrope.variable, fraunces.variable, geistMono.variable)}
    >
      <body className="min-h-svh">
        <ThemeProvider defaultTheme="system" enableSystem>
          {children}
          <ThemedToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
