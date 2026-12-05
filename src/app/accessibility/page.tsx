import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { charityLegal, site } from "@/content/site";

export const metadata: Metadata = {
  title: "Accessibility",
  description: `Accessibility statement for the ${site.nameFull} website, including on-page accessibility controls.`,
  alternates: { canonical: charityLegal.accessibilityPath },
};

export default function AccessibilityPage() {
  return (
    <LegalPageShell title="Accessibility statement" eyebrow="Using this website">
      <p>
        {charityLegal.registeredName} wants everyone to be able to use this website — including
        people who use larger text, higher contrast, keyboard navigation, or assistive technology.
      </p>

      <section aria-labelledby="controls-heading">
        <h2 id="controls-heading" className="font-display text-xl font-semibold text-deep">
          Accessibility button on every page
        </h2>
        <p className="mt-2">
          Use the <strong className="text-deep">Accessibility</strong> button (bottom-left) to:
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>
            <strong className="text-deep">Larger text</strong> — increases the base text size across
            the site
          </li>
          <li>
            <strong className="text-deep">Higher contrast</strong> — strengthens text and link
            contrast against backgrounds
          </li>
          <li>
            <strong className="text-deep">Underline links</strong> — underlines links so they are
            easier to recognise
          </li>
          <li>
            <strong className="text-deep">Reduce motion</strong> — turns off non-essential animations
            and transitions
          </li>
        </ul>
        <p className="mt-3">
          Your choices are stored only in this browser (local storage) so they stay on when you
          return. Use Reset in the panel to clear them.
        </p>
      </section>

      <section aria-labelledby="measures-heading">
        <h2 id="measures-heading" className="font-display text-xl font-semibold text-deep">
          What we have put in place
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>Skip link to jump straight to the main content</li>
          <li>Page language set to British English</li>
          <li>Visible focus styles on interactive controls</li>
          <li>Text alternatives on key images; posters can be enlarged for a closer look</li>
          <li>Forms that can be completed with a keyboard</li>
        </ul>
      </section>

      <section aria-labelledby="limits-heading">
        <h2 id="limits-heading" className="font-display text-xl font-semibold text-deep">
          Known limits
        </h2>
        <p className="mt-2">
          Some content is outside our full control — for example embedded Google Maps, Google
          Calendar, or Facebook previews. Event and community posters are photographs or graphics;
          we provide enlarge-on-click viewing, but text inside a poster image is not always readable
          by screen readers. Where that information matters, we also repeat key details in ordinary
          page text where practical.
        </p>
      </section>

      <section aria-labelledby="feedback-heading">
        <h2 id="feedback-heading" className="font-display text-xl font-semibold text-deep">
          Feedback and contact
        </h2>
        <p className="mt-2">
          If you find a barrier on this website, please tell us so we can improve it. Email{" "}
          <a
            href={`mailto:${charityLegal.email}`}
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            {charityLegal.email}
          </a>{" "}
          or use the contact form under{" "}
          <Link
            href="/#visit"
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            Visit us
          </Link>
          .
        </p>
      </section>

      <p className="text-sm text-earth/80">
        This statement relates to the public {site.nameShort} Temple website. Charity registration
        details are on our{" "}
        <Link
          href={charityLegal.legalPath}
          className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
        >
          Charity & legal
        </Link>{" "}
        page.
      </p>
    </LegalPageShell>
  );
}
