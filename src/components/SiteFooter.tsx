import Link from "next/link";
import { charityLegal, connect, footer, site, visit } from "@/content/site";

const linkClass =
  "font-medium text-gold underline-offset-4 transition hover:text-parchment hover:underline";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const mapsUrl = connect.map.openInMapsUrl;
  const addressLines = charityLegal.registeredOfficeLines.slice(1);

  return (
    <footer className="border-t border-gold/20 bg-deep text-parchment">
      <div className="mx-auto max-w-7xl px-4 pb-4 pt-7 sm:px-6 sm:pb-6 sm:pt-12 lg:pb-8 lg:pt-14">
        <div className="grid gap-6 sm:gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
          <div className="min-w-0 text-center lg:text-left">
            <p className="font-display text-base font-semibold leading-snug text-parchment sm:text-lg lg:text-xl">
              {site.nameFull}
            </p>
            <address className="mt-2 text-sm not-italic leading-relaxed text-parchment-muted sm:mt-3">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block rounded-sm outline-none ring-gold/40 transition hover:text-parchment focus-visible:ring-2"
                aria-label={`${addressLines.join(", ")} — open in Google Maps`}
              >
                {addressLines.map((line) => (
                  <span key={line} className="block hover:underline">
                    {line}
                  </span>
                ))}
              </a>
            </address>
            <p className="mt-2.5 text-xs leading-snug text-gold sm:mt-4 sm:text-sm sm:font-medium">
              Registered charity ·{" "}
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

          <div className="grid grid-cols-2 gap-6 text-left sm:contents">
            <div className="min-w-0 sm:text-center lg:text-left">
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-gold/90 sm:text-xs">
                Contact
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-parchment-muted sm:mt-3 sm:space-y-2">
                <li>
                  <a href={`mailto:${visit.email}`} className={`${linkClass} break-all`}>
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
                    <span className="sm:hidden">Facebook</span>
                    <span className="hidden sm:inline">{footer.officialFacebookLabel}</span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="min-w-0 sm:text-center lg:text-left">
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-gold/90 sm:text-xs">
                Legal
              </p>
              <nav
                className="mt-2 flex flex-col gap-1.5 text-sm sm:mt-3 sm:gap-2"
                aria-label="Legal and policies"
              >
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
                  Charity Commission
                </a>
              </nav>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center gap-1 border-t border-parchment/10 pt-3 text-center text-[0.7rem] text-parchment-muted/85 sm:mt-8 sm:flex-row sm:items-end sm:justify-between sm:gap-3 sm:pt-5 sm:text-left sm:text-xs lg:mt-10">
          <p className="lg:pl-[11.5rem]">
            © {year} {site.nameFull}. {footer.rightsReserved}
          </p>
          <p className="leading-snug sm:text-right">
            <a
              href={footer.builtByUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-gold/90 underline-offset-4 transition hover:text-parchment hover:underline"
            >
              Designed by {footer.builtByName}
            </a>
            <span className="mt-0.5 block text-[0.65rem] text-parchment-muted/90 sm:text-[0.7rem]">
              ({footer.builtByRoles})
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
