import Link from "next/link";
import { EventImageLightbox } from "@/components/EventImageLightbox";
import { MembershipPayForm } from "@/components/MembershipPayForm";
import { charityLegal, getMembershipParagraphs, visit } from "@/content/site";

function renderParagraphWithEmail(p: string) {
  const email = visit.email;
  if (!p.includes(email)) return p;

  const parts = p.split(email);
  return (
    <>
      {parts[0]}
      <a
        href={`mailto:${email}`}
        className="font-semibold text-gold-dim underline underline-offset-4 hover:text-deep"
      >
        {email}
      </a>
      {parts.slice(1).join(email)}
    </>
  );
}

export function MembershipSection() {
  return (
    <section
      id="membership"
      className="border-t border-gold/15 bg-parchment-muted/40 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-2xl border border-gold/30 bg-deep/5 p-4 shadow-sm sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_17.5rem] lg:items-start lg:gap-10 sm:gap-8">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-deep sm:text-3xl">
                {visit.membershipHeading}
              </h2>
              <p className="mt-2 text-sm text-earth/90">
                Payments support{" "}
                <strong className="font-semibold text-deep">{charityLegal.registeredName}</strong>, a
                registered charity in England and Wales (charity number{" "}
                <Link
                  href={charityLegal.legalPath}
                  className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
                >
                  {charityLegal.charityNumber}
                </Link>
                ).
              </p>
              <div className="mt-4 max-w-prose space-y-3 text-sm leading-relaxed text-earth sm:text-base">
                {getMembershipParagraphs().map((p, i) => (
                  <p key={i} className="break-words">
                    {renderParagraphWithEmail(p)}
                  </p>
                ))}
              </div>
            </div>

            <div className="hidden shrink-0 justify-self-end lg:block lg:w-full">
              <div className="relative mx-auto aspect-square w-full max-w-[17.5rem]">
                <EventImageLightbox
                  src="/laxmi-maa.png"
                  alt="Laxmi Maa, goddess of wealth"
                  sizes="(max-width: 1024px) 0px, 280px"
                  className="object-contain object-center"
                  ariaLabelOpen="Enlarge Laxmi Maa image"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 min-w-0 lg:mt-8">
            <div className="mb-4 rounded-xl border border-gold/40 bg-white px-4 py-3 text-sm leading-relaxed shadow-sm sm:px-5 sm:py-4">
              <p className="font-semibold text-deep">{visit.membershipFormOnlyNotice}</p>
              <p className="mt-1 text-earth">
                {visit.membershipFormOnlyContactLead}{" "}
                <a
                  href="#contact"
                  className="font-semibold text-gold-dim underline underline-offset-4 hover:text-deep"
                >
                  {visit.membershipFormOnlyContactLink}
                </a>{" "}
                {visit.membershipFormOnlyContactTail}
              </p>
            </div>
            <MembershipPayForm />
          </div>
        </div>
      </div>
    </section>
  );
}
