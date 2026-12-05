import type { Metadata } from "next";
import Link from "next/link";
import { EventImageLightbox } from "@/components/EventImageLightbox";
import { LegalPageShell } from "@/components/LegalPageShell";
import { charityLegal, site, visit } from "@/content/site";

export const metadata: Metadata = {
  title: "Charity & legal",
  description: `${charityLegal.registeredName} — registered charity number ${charityLegal.charityNumber}. Legal information for the Temple website.`,
  alternates: { canonical: charityLegal.legalPath },
};

export default function LegalPage() {
  return (
    <LegalPageShell title="Charity & legal information" eyebrow="Registered charity">
      <p>
        This website is operated by{" "}
        <strong className="text-deep">{charityLegal.registeredName}</strong> (also known as{" "}
        {charityLegal.workingName}), a {charityLegal.organisationType.toLowerCase()}.
      </p>

      <section aria-labelledby="charity-status-heading" className="rounded-2xl border border-gold/25 bg-parchment-muted/40 p-5 sm:p-6">
        <h2 id="charity-status-heading" className="font-display text-xl font-semibold text-deep">
          Charity registration
        </h2>
        <dl className="mt-4 space-y-3 text-sm sm:text-base">
          <div>
            <dt className="font-semibold text-deep">Registered name</dt>
            <dd>{charityLegal.registeredName}</dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Registered charity number</dt>
            <dd>
              <a
                href={charityLegal.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
              >
                {charityLegal.charityNumber}
              </a>{" "}
              <span className="text-earth/80">(Charity Commission for England and Wales)</span>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Registered</dt>
            <dd>{charityLegal.registered}</dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Regulator</dt>
            <dd>{charityLegal.regulator}</dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Registered office</dt>
            <dd>
              {charityLegal.registeredOfficeLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Email</dt>
            <dd>
              <a
                href={`mailto:${charityLegal.email}`}
                className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
              >
                {charityLegal.email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Telephone (Temple / this website)</dt>
            <dd>
              <a
                href={charityLegal.phoneHref}
                className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
              >
                {charityLegal.phoneDisplay}
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Telephone (Charity Commission listing)</dt>
            <dd>
              <a
                href={charityLegal.commissionPhoneHref}
                className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
              >
                {charityLegal.commissionPhoneDisplay}
              </a>
              <span className="mt-1 block text-sm text-earth/80">
                Shown on the public Charity Commission contact page. If this number is out of date,
                a trustee should update it in the Commission’s online services so the register matches
                the Temple’s current contact details.
              </span>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-deep">Websites we operate</dt>
            <dd>
              {charityLegal.websites.map((host) => (
                <span key={host} className="mr-3 inline-block">
                  {host}
                </span>
              ))}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-earth/90">
          Also known as: {charityLegal.alsoKnownAs.join("; ")}.
        </p>
        <p className="mt-2 text-sm">
          <a
            href={charityLegal.registerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            View this charity on the Charity Commission register
          </a>
        </p>
      </section>

      <section aria-labelledby="plaque-heading">
        <h2 id="plaque-heading" className="font-display text-xl font-semibold text-deep">
          Entrance plaque
        </h2>
        <p className="mt-2">
          The charity name, address, historic website, and registered charity number are shown on the
          plaque at the Temple entrance. Tap or click to enlarge.
        </p>
        <div className="relative mt-4 aspect-[3/4] max-w-sm overflow-hidden rounded-2xl border border-gold/25 bg-parchment-muted/50 shadow-sm">
          <EventImageLightbox
            src={charityLegal.plaqueImageSrc}
            alt={charityLegal.plaqueImageAlt}
            sizes="(max-width: 640px) 100vw, 24rem"
            className="object-cover object-center"
            allowImageContext
            ariaLabelOpen="Enlarge charity entrance plaque"
          />
        </div>
      </section>

      <section aria-labelledby="fundraising-heading">
        <h2 id="fundraising-heading" className="font-display text-xl font-semibold text-deep">
          Memberships & donations
        </h2>
        <p className="mt-2">
          Online membership and donation payments on this site are collected for{" "}
          {charityLegal.registeredName} (registered charity number {charityLegal.charityNumber}). Card
          payments are processed by SumUp; we do not store full card details on this website.
        </p>
        <p className="mt-2">
          <Link
            href="/#membership"
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            Go to Memberships & Donation
          </Link>
        </p>
      </section>

      <section aria-labelledby="policies-heading">
        <h2 id="policies-heading" className="font-display text-xl font-semibold text-deep">
          Related policies
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <Link
              href={charityLegal.privacyPath}
              className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
            >
              Privacy notice
            </Link>{" "}
            — how we handle personal information from the contact and membership forms.
          </li>
          <li>
            <Link
              href={charityLegal.accessibilityPath}
              className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
            >
              Accessibility statement
            </Link>{" "}
            — how we aim to make this site usable, and the on-page accessibility controls.
          </li>
        </ul>
      </section>

      <p className="text-sm text-earth/80">
        For day-to-day Temple enquiries use{" "}
        <a
          href={`mailto:${visit.email}`}
          className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
        >
          {visit.email}
        </a>{" "}
        or the contact form on the{" "}
        <Link href="/#visit" className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline">
          Visit us
        </Link>{" "}
        section of the {site.nameShort} website.
      </p>
    </LegalPageShell>
  );
}
