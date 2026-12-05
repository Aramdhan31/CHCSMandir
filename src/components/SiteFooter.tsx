import Link from "next/link";
import { charityLegal, footer, site, visit } from "@/content/site";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const address = charityLegal.registeredOfficeLines.slice(1).join(", ");
  return (
    <footer className="border-t border-gold/20 bg-deep text-parchment pb-[env(safe-area-inset-bottom,0px)]">
      <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:px-6 sm:py-12">
        <p className="font-display text-base font-semibold leading-snug text-parchment break-words sm:text-lg">
          {site.nameFull}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-parchment-muted break-words">{address}</p>
        <p className="mt-3 text-sm font-medium leading-relaxed text-gold">
          {charityLegal.footerStatusLine}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-parchment-muted/90">
          <a
            href={charityLegal.registerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline"
          >
            View on the Charity Commission register
          </a>
        </p>

        <nav
          className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm"
          aria-label="Legal and policies"
        >
          <Link
            href={charityLegal.legalPath}
            className="font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline"
          >
            Charity & legal
          </Link>
          <Link
            href={charityLegal.privacyPath}
            className="font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline"
          >
            Privacy
          </Link>
          <Link
            href={charityLegal.accessibilityPath}
            className="font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline"
          >
            Accessibility
          </Link>
          <a
            href={`mailto:${visit.email}`}
            className="font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline"
          >
            {visit.email}
          </a>
        </nav>

        <p className="mt-6 text-xs leading-relaxed text-parchment-muted/90 sm:text-sm">
          Copyright © {year} {site.nameFull}. {footer.rightsReserved}
        </p>
        <p className="mt-5 text-xs text-parchment-muted/90">
          <a
            href={footer.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline"
          >
            {footer.officialFacebookLabel}
          </a>
        </p>
        <p className="mt-2 text-[0.7rem] text-parchment-muted/80">
          <a
            href="https://arpk.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline"
          >
            Built by Arjun Ramdhan
          </a>
        </p>
      </div>
    </footer>
  );
}
