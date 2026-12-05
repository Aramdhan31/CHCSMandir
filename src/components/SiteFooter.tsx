import Link from "next/link";
import { charityLegal, footer, site, visit } from "@/content/site";

const linkClass =
  "font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gold/20 bg-deep text-parchment pb-[env(safe-area-inset-bottom,0px)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="grid gap-10 sm:gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
          <div className="min-w-0 text-center lg:text-left">
            <p className="font-display text-lg font-semibold leading-snug text-parchment sm:text-xl">
              {site.nameFull}
            </p>
            <address className="mt-3 space-y-0.5 text-sm not-italic leading-relaxed text-parchment-muted">
              {charityLegal.registeredOfficeLines.slice(1).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </address>
            <p className="mt-4 text-sm font-medium leading-snug text-gold">
              Registered charity in England and Wales
            </p>
            <p className="mt-1 text-sm text-parchment-muted">
              Charity number{" "}
              <a
                href={charityLegal.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                {charityLegal.charityNumber}
              </a>
            </p>
          </div>

          <div className="min-w-0 text-center lg:text-left">
            <p className="text-xs font-semibold uppercase tracking-wide text-gold/90">Contact</p>
            <ul className="mt-3 space-y-2 text-sm text-parchment-muted">
              <li>
                <a href={`mailto:${visit.email}`} className={linkClass}>
                  {visit.email}
                </a>
              </li>
              <li>
                <a href={visit.phoneHref} className={linkClass}>
                  {visit.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={footer.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {footer.officialFacebookLabel}
                </a>
              </li>
            </ul>
          </div>

          <div className="min-w-0 text-center lg:text-left">
            <p className="text-xs font-semibold uppercase tracking-wide text-gold/90">Legal</p>
            <nav className="mt-3 flex flex-col gap-2 text-sm" aria-label="Legal and policies">
              <Link href={charityLegal.legalPath} className={linkClass}>
                Charity & legal
              </Link>
              <Link href={charityLegal.privacyPath} className={linkClass}>
                Privacy
              </Link>
              <Link href={charityLegal.accessibilityPath} className={linkClass}>
                Accessibility
              </Link>
              <a
                href={charityLegal.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Charity Commission register
              </a>
            </nav>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-2 border-t border-parchment/10 pt-6 text-center text-xs text-parchment-muted/85 sm:mt-12 sm:flex-row sm:justify-between sm:text-left">
          <p>
            Copyright © {year} {site.nameFull}. {footer.rightsReserved}
          </p>
          <p>
            <a
              href="https://arpk.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-gold/90 underline-offset-4 transition hover:text-parchment hover:underline"
            >
              Built by Arjun Ramdhan
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
