import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { EventImageLightbox } from "@/components/EventImageLightbox";
import { LegalPageShell } from "@/components/LegalPageShell";
import { charityLegal, site, visit } from "@/content/site";

export const metadata: Metadata = {
  title: "Charity & legal",
  description: `${charityLegal.registeredName} — registered charity number ${charityLegal.charityNumber}. Legal information for the Temple website.`,
  alternates: { canonical: charityLegal.legalPath },
};

const linkClass =
  "font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline";

function Fact({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1 border-b border-gold/15 py-3.5 last:border-b-0 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4 sm:py-4">
      <dt className="text-sm font-semibold text-deep sm:pt-0.5">{label}</dt>
      <dd className="min-w-0 text-sm leading-relaxed text-earth sm:text-base">{children}</dd>
    </div>
  );
}

export default function LegalPage() {
  return (
    <LegalPageShell title="Charity & legal information" eyebrow="Registered charity">
      <p className="text-base leading-relaxed text-earth sm:text-lg">
        This website is operated by{" "}
        <strong className="text-deep">{charityLegal.registeredName}</strong> (also known as{" "}
        {charityLegal.workingName}), a {charityLegal.organisationType.toLowerCase()}.
      </p>

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,18rem)] lg:gap-12">
        <section aria-labelledby="charity-status-heading" className="min-w-0">
          <h2
            id="charity-status-heading"
            className="font-display text-xl font-semibold text-deep sm:text-2xl"
          >
            Charity registration
          </h2>

          <dl className="mt-4 rounded-2xl border border-gold/20 bg-white/70 px-4 sm:px-5">
            <Fact label="Registered name">{charityLegal.registeredName}</Fact>
            <Fact label="Charity number">
              <a href={charityLegal.registerUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {charityLegal.charityNumber}
              </a>
              <span className="mt-1 block text-sm text-earth/75">
                Charity Commission for England and Wales
              </span>
            </Fact>
            <Fact label="Registered">{charityLegal.registered}</Fact>
            <Fact label="Regulator">{charityLegal.regulator}</Fact>
            <Fact label="Registered office">
              <span className="block space-y-0.5">
                {charityLegal.registeredOfficeLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </Fact>
            <Fact label="Email">
              <a href={`mailto:${charityLegal.email}`} className={linkClass}>
                {charityLegal.email}
              </a>
            </Fact>
            <Fact label="Telephone">
              <a href={charityLegal.phoneHref} className={linkClass}>
                {charityLegal.phoneDisplay}
              </a>
              <span className="mt-1 block text-sm text-earth/75">Temple / this website</span>
            </Fact>
            <Fact label="Also listed as">
              <a href={charityLegal.commissionPhoneHref} className={linkClass}>
                {charityLegal.commissionPhoneDisplay}
              </a>
              <span className="mt-1 block text-sm text-earth/75">
                On the Charity Commission contact page (update there if out of date)
              </span>
            </Fact>
            <Fact label="Website">
              {charityLegal.websiteDomain}
              <span className="mt-1 block text-sm text-earth/75">
                {charityLegal.websiteNote}
              </span>
            </Fact>
            <Fact label="Email domain">
              {charityLegal.emailDomain}
              <span className="mt-1 block text-sm text-earth/75">
                {charityLegal.emailDomainNote}
              </span>
            </Fact>
            <Fact label="Also known as">{charityLegal.alsoKnownAs.join(" · ")}</Fact>
          </dl>

          <p className="mt-4 text-sm">
            <a
              href={charityLegal.registerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              View on the Charity Commission register
            </a>
          </p>
        </section>

        <section aria-labelledby="plaque-heading" className="min-w-0">
          <h2 id="plaque-heading" className="font-display text-xl font-semibold text-deep sm:text-2xl">
            Entrance plaque
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-earth">
            Name, address, website ({charityLegal.websiteDomain}) and charity number as shown at the
            Temple entrance. Tap to enlarge.
          </p>
          <figure className="mt-4 max-w-xs lg:max-w-none">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#2a1810] shadow-sm ring-1 ring-gold/20">
              <EventImageLightbox
                src={charityLegal.plaqueImageSrc}
                alt={charityLegal.plaqueImageAlt}
                sizes="(max-width: 1024px) 20rem, 18rem"
                className="object-contain object-center"
                allowImageContext
                ariaLabelOpen="Enlarge charity entrance plaque"
              />
            </div>
            <figcaption className="mt-2 text-center text-xs leading-relaxed text-earth/80">
              Photograph of the Temple entrance plaque
            </figcaption>
          </figure>
        </section>
      </div>

      <section
        aria-labelledby="fundraising-heading"
        className="rounded-2xl border border-gold/20 bg-parchment-muted/35 px-5 py-5 sm:px-6"
      >
        <h2 id="fundraising-heading" className="font-display text-xl font-semibold text-deep">
          Memberships & donations
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-earth sm:text-base">
          Online membership and donation payments on this site are collected for{" "}
          {charityLegal.registeredName} (registered charity number {charityLegal.charityNumber}).
          Card payments are processed by SumUp; we do not store full card details on this website.
        </p>
        <p className="mt-3">
          <Link href="/#membership" className={linkClass}>
            Go to Memberships & Donation
          </Link>
        </p>
      </section>

      <section aria-labelledby="policies-heading">
        <h2 id="policies-heading" className="font-display text-xl font-semibold text-deep">
          Related policies
        </h2>
        <ul className="mt-3 space-y-3 text-sm sm:text-base">
          <li className="leading-relaxed">
            <Link href={charityLegal.privacyPath} className={linkClass}>
              Privacy notice
            </Link>
            <span className="text-earth">
              {" "}
              — how we handle personal information from the contact and membership forms.
            </span>
          </li>
          <li className="leading-relaxed">
            <Link href={charityLegal.accessibilityPath} className={linkClass}>
              Accessibility statement
            </Link>
            <span className="text-earth">
              {" "}
              — how we aim to make this site usable, and the on-page accessibility controls.
            </span>
          </li>
        </ul>
      </section>

      <p className="border-t border-gold/15 pt-6 text-sm leading-relaxed text-earth/85">
        For day-to-day Temple enquiries use{" "}
        <a href={`mailto:${visit.email}`} className={linkClass}>
          {visit.email}
        </a>{" "}
        or the contact form on the{" "}
        <Link href="/#visit" className={linkClass}>
          Visit us
        </Link>{" "}
        section of the {site.nameShort} website.
      </p>
    </LegalPageShell>
  );
}
