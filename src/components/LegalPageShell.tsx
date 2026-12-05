import Link from "next/link";
import type { ReactNode } from "react";
import { PreviewBanner } from "@/components/PreviewBanner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { charityLegal } from "@/content/site";

export function LegalPageShell({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
}) {
  return (
    <>
      <PreviewBanner />
      <SiteHeader />
      <main id="main">
        <header className="border-b border-gold/15 bg-deep bg-grain text-parchment">
          <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-wide text-gold">{eyebrow}</p>
            <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
            <p className="mt-4 text-sm text-parchment-muted">
              <Link href="/" className="underline-offset-4 hover:text-gold hover:underline">
                Home
              </Link>
              <span aria-hidden className="mx-2 text-parchment-muted/60">
                /
              </span>
              <span>{title}</span>
            </p>
          </div>
        </header>
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="prose-legal space-y-10 text-base leading-relaxed text-earth sm:space-y-12">
            {children}
          </div>
          <nav
            className="mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-gold/20 pt-6 text-sm font-semibold text-gold-dim"
            aria-label="Legal pages"
          >
            <Link href={charityLegal.legalPath} className="underline-offset-4 hover:text-deep hover:underline">
              Charity & legal
            </Link>
            <Link
              href={charityLegal.privacyPath}
              className="underline-offset-4 hover:text-deep hover:underline"
            >
              Privacy
            </Link>
            <Link
              href={charityLegal.accessibilityPath}
              className="underline-offset-4 hover:text-deep hover:underline"
            >
              Accessibility
            </Link>
          </nav>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
