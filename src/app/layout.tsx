import type { Metadata, Viewport } from "next";
import { Fraunces, Newsreader } from "next/font/google";
import "./globals.css";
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
};

const siteUrl = getSiteUrl();
const siteDescription = `${site.nameFull} — Hindu Temple at 16 Ostade Road, London SW2 2BB. ${site.tagline}`;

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
  },
  twitter: {
    card: "summary_large_image",
    title: brand.appName,
    description: site.tagline,
  },
  robots: {
    index: true,
    follow: true,
  },
  // Tab/bookmark: `icon.png` + `apple-icon.png` (red Om via `npm run icons`).
  // Social link preview: `opengraph-image.jpg` / `twitter-image.jpg` (mandir interior).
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
        <HashScrollHandler />
        <ImagePrivacyGuard />
        {children}
      </body>
    </html>
  );
}
