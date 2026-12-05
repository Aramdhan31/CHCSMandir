import { buildSiteJsonLd } from "@/lib/seo";

/** Structured data so Google can link CHCS / CHCS Temple / CHCS Mandir to this site. */
export function SiteJsonLd() {
  const data = buildSiteJsonLd();
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
