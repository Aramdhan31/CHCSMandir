import type { Metadata, Viewport } from "next";
import { Fraunces, Newsreader } from "next/font/google";
import "./globals.css";
import {
  AccessibilityControls,
  AccessibilityProvider,
} from "@/components/AccessibilityControls";
import { HashScrollHandler } from "@/components/HashScrollHandler";
import { ImagePrivacyGuard } from "@/components/ImagePrivacyGuard";
import { brand, site } from "@/content/site";
import { getSiteUrl } from "@/lib/siteUrl";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2a1810",
  viewportFit: "cover",
};

const siteUrl = getSiteUrl();
const siteDescription = `${site.nameFull} — Hindu Temple at 16 Ostade Road, London SW2 2BB. ${site.tagline}`;
/** Stable public URL WhatsApp / Facebook can fetch (not the tab Om icon). */
const socialShareImage = {
  url: "/og-share.jpg",
  width: 1200,
  height: 630,
  alt: `${site.nameFull} — temple interior, Brixton`,
};

export const metadata: Metadata = {
  title: {
    default: brand.appName,
    // Leading CHCS survives tab truncation (browsers usually clip the end first).
    template: `${site.nameShort} — %s`,
  },
  description: siteDescription,
  metadataBase: new URL(siteUrl),
  applicationName: brand.appName,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${site.nameShort} · ${brand.appName} · ${site.nameFull}`,
    description: site.tagline,
    url: siteUrl,
    siteName: site.nameFull,
    locale: "en_GB",
    type: "website",
    images: [socialShareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: brand.appName,
    description: site.tagline,
    images: [socialShareImage.url],
  },
  robots: {
    index: true,
    follow: true,
  },
  // Tab/bookmark: `icon.png` + `apple-icon.png` (red Om via `npm run icons`).
  // Social link preview: `public/og-share.jpg` (mandir interior) — explicit so WhatsApp does not fall back to the Om.
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      className={`${fraunces.variable} ${newsreader.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="format-detection" content="telephone=no" />
      </head>
      <body suppressHydrationWarning>
        <AccessibilityProvider>
          <a
            href="#main"
            className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:inline-flex focus:h-auto focus:w-auto focus:overflow-visible focus:rounded-lg focus:bg-parchment focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-deep focus:shadow-lg focus:[clip:auto]"
          >
            Skip to main content
          </a>
          <HashScrollHandler />
          <ImagePrivacyGuard />
          {children}
          <AccessibilityControls />
        </AccessibilityProvider>
      </body>
    </html>
  );
}
