import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/siteUrl";

/** Public pages only — admin / API / test routes are omitted. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const lastModified = new Date();

  return [
    {
      url: base,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${base}/executive-committee`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
}
