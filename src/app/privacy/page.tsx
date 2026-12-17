import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { charityLegal, site, visit } from "@/content/site";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: `Privacy notice for ${site.nameFull} — how we use personal information from this website.`,
  alternates: { canonical: charityLegal.privacyPath },
};

export default function PrivacyPage() {
  return (
    <LegalPageShell title="Privacy notice" eyebrow="Data protection">
      <p>
        This privacy notice explains what personal information {charityLegal.registeredName}{" "}
        (“we”, “us”, “the Temple”) collects through this website, why we use it, and your rights.
        We are a registered charity in England and Wales (charity number{" "}
        <Link
          href={charityLegal.legalPath}
          className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
        >
          {charityLegal.charityNumber}
        </Link>
        ).
      </p>

      <section aria-labelledby="who-heading">
        <h2 id="who-heading" className="font-display text-xl font-semibold text-deep">
          Who is responsible
        </h2>
        <p className="mt-2">
          The data controller for information collected via this website is{" "}
          {charityLegal.registeredName}, {charityLegal.registeredOfficeLines.slice(1).join(", ")}.
          Contact us at{" "}
          <a
            href={`mailto:${charityLegal.email}`}
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            {charityLegal.email}
          </a>
          .
        </p>
      </section>

      <section aria-labelledby="what-heading">
        <h2 id="what-heading" className="font-display text-xl font-semibold text-deep">
          What we collect
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>
            <strong className="text-deep">Contact form:</strong> name, email address, subject and
            message, so we can reply to enquiries.
          </li>
          <li>
            <strong className="text-deep">Membership / donation form:</strong> name, optional
            nickname, optional email and phone, payment type and amounts you enter, and related
            notes you provide.
          </li>
          <li>
            <strong className="text-deep">Technical data:</strong> basic server logs (such as IP
            address, browser type and time of request) that hosting providers may keep for security
            and reliability. We do not run advertising trackers on this site.
          </li>
        </ul>
      </section>

      <section aria-labelledby="why-heading">
        <h2 id="why-heading" className="font-display text-xl font-semibold text-deep">
          Why we use it
        </h2>
        <p className="mt-2">We use personal information to:</p>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>Respond to messages sent through the contact form</li>
          <li>Record and confirm membership and donation intentions / payments</li>
          <li>Send a payment confirmation email when you provide an email address and payment succeeds</li>
          <li>Keep the website secure and working</li>
          <li>Meet our charity and accounting duties where relevant</li>
        </ul>
        <p className="mt-3">
          Our lawful bases are typically <strong className="text-deep">legitimate interests</strong>{" "}
          (running the Temple and responding to you) and, where you are arranging membership or a
          donation, steps needed for that arrangement / our{" "}
          <strong className="text-deep">legal obligations</strong> as a charity.
        </p>
      </section>

      <section aria-labelledby="share-heading">
        <h2 id="share-heading" className="font-display text-xl font-semibold text-deep">
          Who we share it with
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>
            <strong className="text-deep">Email:</strong> messages may be sent using our Temple email
            account ({visit.email} / noreply sender used for automated mail).
          </li>
          <li>
            <strong className="text-deep">Supabase:</strong> form and membership records may be stored
            in our database so committee volunteers can administer them securely.
          </li>
          <li>
            <strong className="text-deep">SumUp:</strong> when you pay online, SumUp processes the
            card payment. Their privacy notice applies to payment data they handle.
          </li>
          <li>
            <strong className="text-deep">Google reCAPTCHA:</strong> the contact form and the
            membership and donation form use Google reCAPTCHA to check that a person sent them.
            Google receives that check, which can include your IP address and browser details.{" "}
            <a
              href="https://policies.google.com/privacy"
              className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google’s privacy policy
            </a>{" "}
            applies to that check.
          </li>
          <li>
            We do not sell your personal information. We only share it where needed to run the Temple,
            process a payment you started, or where the law requires.
          </li>
        </ul>
      </section>

      <section aria-labelledby="cookies-heading">
        <h2 id="cookies-heading" className="font-display text-xl font-semibold text-deep">
          Cookies and similar technology
        </h2>
        <p className="mt-2">
          This site uses essential storage needed for the site to function (for example remembering
          accessibility display choices you set in the accessibility panel). The contact form and
          the membership and donation form also load Google reCAPTCHA, which sets its own cookie
          while it checks the form. We do not use non-essential marketing
          cookies. If that changes, we will update this notice and seek consent where required.
        </p>
      </section>

      <section aria-labelledby="keep-heading">
        <h2 id="keep-heading" className="font-display text-xl font-semibold text-deep">
          How long we keep it
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>
            <strong className="text-deep">Contact form messages:</strong> usually up to 24 months
            after we close the enquiry, unless we need them longer for a follow-up or complaint.
          </li>
          <li>
            <strong className="text-deep">Membership and donation records:</strong> kept for charity
            administration and accounting — typically at least 6 years (and longer if the law or our
            auditors require it).
          </li>
          <li>
            <strong className="text-deep">Payment confirmations:</strong> copies of confirmation
            emails or payment status we hold are kept with the related membership / donation record.
          </li>
        </ul>
        <p className="mt-3">You can ask us what we hold about you and request correction or deletion where the law allows.</p>
      </section>

      <section aria-labelledby="children-heading">
        <h2 id="children-heading" className="font-display text-xl font-semibold text-deep">
          Children
        </h2>
        <p className="mt-2">
          This website’s contact and membership forms are intended for adults (or someone acting for
          a family membership). We do not knowingly collect personal data from children through these
          forms for marketing. If you believe a child has sent us personal information in error,
          contact us and we will delete it where appropriate.
        </p>
      </section>

      <section aria-labelledby="security-heading">
        <h2 id="security-heading" className="font-display text-xl font-semibold text-deep">
          Security
        </h2>
        <p className="mt-2">
          We use reputable hosting and database services, and card payments are handled by SumUp over
          encrypted connections. No method of transmission over the internet is completely secure; we
          take reasonable steps to protect information we hold.
        </p>
      </section>

      <section aria-labelledby="rights-heading">
        <h2 id="rights-heading" className="font-display text-xl font-semibold text-deep">
          Your rights
        </h2>
        <p className="mt-2">
          Under UK GDPR you may have rights to access, correct, delete or restrict use of your
          personal information, and to object to certain processing. To exercise these rights, email{" "}
          <a
            href={`mailto:${charityLegal.email}`}
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            {charityLegal.email}
          </a>
          . You can also complain to the{" "}
          <a
            href="https://ico.org.uk/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            Information Commissioner’s Office (ICO)
          </a>
          .
        </p>
      </section>

      <section aria-labelledby="review-heading">
        <h2 id="review-heading" className="font-display text-xl font-semibold text-deep">
          Review by the charity
        </h2>
        <p className="mt-2">
          Trustees (or a nominated officer) should review this notice from time to time, confirm
          whether the charity needs to register with the ICO as a data controller, and keep retention
          practice in line with how records are actually stored. This page is written for a small
          registered charity website and is not a substitute for formal legal advice.
        </p>
      </section>

      <p className="text-sm text-earth/80">
        Last updated: {new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}.
        For charity registration details see our{" "}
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
