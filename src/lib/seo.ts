import { brand, charityLegal, footer, visit } from "@/content/site";
import { getSiteUrl } from "@/lib/siteUrl";

/** Search aliases people type — any capitalisation; Google matches case-insensitively. */
export const seoAlternateNames = [
  "CHCS",
  "CHCS Temple",
  "CHCS Mandir",
  "CHCS London",
  "CHCS Brixton",
  "Caribbean Hindu Cultural Society",
  "The Caribbean Hindu Cultural Society",
  "Caribbean Hindu Society",
  "C H S",
] as const;

/**
 * Google title — keep ~50–60 characters so the full name fits in the blue link.
 * (Longer titles get cut; “CHCS Temple” alone is too short for the society name.)
 */
export const seoTitleDefault = "Caribbean Hindu Cultural Society | Brixton";

/**
 * Meta description Google should show.
 * Keep schedule lines out of early page copy (and use data-nosnippet) so Google does not
 * invent “Wednesdays, 11:00am…” snippets from the body instead of this text.
 */
export const seoDescription =
  "Caribbean Hindu Cultural Society (CHCS) — Hindu temple at 16 Ostade Road, Brixton, London SW2 2BB. Open to all for worship, festivals and community.";

export function buildSiteJsonLd() {
  const base = getSiteUrl();
  const logoUrl = `${base}${brand.logoSrc}`;
  const imageUrl = `${base}/og-share.jpg`;
  const lat = visit.directions.parkingMap.templeLat;
  const lng = visit.directions.parkingMap.templeLng;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["HinduTemple", "PlaceOfWorship", "NGO"],
        "@id": `${base}/#organization`,
        name: charityLegal.workingName,
        legalName: charityLegal.registeredName,
        alternateName: [...seoAlternateNames],
        url: base,
        logo: logoUrl,
        image: [imageUrl, logoUrl],
        description: seoDescription,
        email: charityLegal.email,
        telephone: charityLegal.phoneDisplay.replace(/\s+/g, " "),
        foundingDate: "1959",
        address: {
          "@type": "PostalAddress",
          streetAddress: "16 Ostade Road",
          addressLocality: "Brixton Hill",
          addressRegion: "London",
          postalCode: "SW2 2BB",
          addressCountry: "GB",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: lat,
          longitude: lng,
        },
        hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("16 Ostade Road, London SW2 2BB")}`,
        sameAs: [footer.facebookUrl, charityLegal.registerUrl],
        identifier: [
          {
            "@type": "PropertyValue",
            name: "Charity Commission number",
            value: charityLegal.charityNumber,
          },
        ],
        areaServed: {
          "@type": "AdministrativeArea",
          name: "London",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: brand.appName,
        alternateName: [...seoAlternateNames],
        description: seoDescription,
        inLanguage: "en-GB",
        publisher: { "@id": `${base}/#organization` },
        about: { "@id": `${base}/#organization` },
      },
      {
        "@type": "WebPage",
        "@id": `${base}/#webpage`,
        url: base,
        name: seoTitleDefault,
        isPartOf: { "@id": `${base}/#website` },
        about: { "@id": `${base}/#organization` },
        description: seoDescription,
        inLanguage: "en-GB",
      },
    ],
  };
}
