import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Prefer this app as tracing root when a parent folder also has a lockfile.
  outputFileTracingRoot: path.join(process.cwd()),
  experimental: {
    /** Event posters are uploaded through a server action. The default 1 MB limit rejects them. */
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  /** Hero and other `<Image quality={…}>` values must be listed for Next.js 16+. */
  images: {
    qualities: [75, 80, 85, 90, 92],
    /** Event images from Supabase Storage (`next/image` requires an allowlist). */
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  /**
   * Dev-only: allow `_next` / HMR when the browser origin is not localhost (e.g. phone on LAN).
   * Comma-separated hostnames or IPs — see `.env.example` for `NEXT_ALLOWED_DEV_ORIGINS`.
   */
  allowedDevOrigins: process.env.NEXT_ALLOWED_DEV_ORIGINS
    ? process.env.NEXT_ALLOWED_DEV_ORIGINS.split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [],
  async redirects() {
    return [
      { source: "/admin/memberships", destination: "/admin/membership", permanent: false },
      { source: "/admin/memberships/:path*", destination: "/admin/membership/:path*", permanent: false },
    ];
  },
  async headers() {
    return [
      // Discourage Google Images for non-JPG assets. Leave `.jpg` / `.jpeg` alone so
      // WhatsApp/Facebook can load `/og-share.jpg` (noimageindex makes them fall back to the Om favicon).
      {
        source: "/:path*\\.(png|webp|avif|gif|svg)",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, noimageindex",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
