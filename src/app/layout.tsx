import type { Metadata, Viewport } from "next";
import { Fraunces, Newsreader } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import {
  AccessibilityControls,
  AccessibilityProvider,
} from "@/components/AccessibilityControls";
import { HashScrollHandler } from "@/components/HashScrollHandler";
import { ImagePrivacyGuard } from "@/components/ImagePrivacyGuard";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { brand, site } from "@/content/site";
import { seoAlternateNames, seoDescription, seoTitleDefault } from "@/lib/seo";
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
/** Stable public URL WhatsApp / Facebook can fetch (not the tab Om icon). */
const socialShareImage = {
  url: "/og-share.jpg",
  width: 1200,
  height: 630,
  alt: `${site.nameFull} — temple interior, Brixton`,
};

export const metadata: Metadata = {
  title: {
    default: seoTitleDefault,
    // Full name first so Google / browser tabs show the society, not only “CHCS Temple”.
    template: `${site.nameFull} — %s`,
  },
  description: seoDescription,
  keywords: [
    ...seoAlternateNames,
    "Hindu Temple Brixton",
    "Hindu Mandir London",
    "Ostade Road Temple",
    "Brixton Hill Hindu Temple",
    "Caribbean Hindu",
    "South London Mandir",
  ],
  metadataBase: new URL(siteUrl),
  applicationName: brand.appName,
  category: "religion",
  alternates: {
    canonical: "/",
  },
  // Absolute icon URLs — helps Google replace the blue globe with the Om logo after recrawl.
  icons: {
    icon: [
      { url: `${siteUrl}/favicon.ico`, sizes: "48x48", type: "image/x-icon" },
      { url: `${siteUrl}/favicon.png`, sizes: "256x256", type: "image/png" },
      { url: `${siteUrl}/icon.png`, sizes: "256x256", type: "image/png" },
    ],
    apple: [{ url: `${siteUrl}/apple-icon.png`, sizes: "512x512", type: "image/png" }],
    shortcut: `${siteUrl}/favicon.ico`,
  },
  openGraph: {
    title: seoTitleDefault,
    description: seoDescription,
    url: siteUrl,
    siteName: site.nameFull,
    locale: "en_GB",
    type: "website",
    images: [socialShareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: seoTitleDefault,
    description: seoDescription,
    images: [socialShareImage.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      // Prefer our meta description over long body extracts (e.g. Wednesday hours).
      "max-snippet": 160,
      "max-video-preview": -1,
    },
  },
  // Optional: set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in production after Search Console setup.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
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
        <SiteJsonLd />
        <Script id="chcs-gtag" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-M7MGZCWL"
          strategy="afterInteractive"
        />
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
