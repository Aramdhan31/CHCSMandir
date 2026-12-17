import Link from "next/link";
import type { ReactNode } from "react";
import { EventImageLightbox } from "@/components/EventImageLightbox";
import { communityProgrammes, visit } from "@/content/site";
import { buildIcsDownloadUrl } from "@/lib/events/calendarLinks";

/** Turn donation wording into a link to the membership & donations section. */
function withDonationLinks(text: string): ReactNode {
  const marker = "Donations are always welcome — see Membership & donations.";
  const idx = text.indexOf(marker);
  if (idx === -1) {
    const fallback = /(donations?)/i.exec(text);
    if (!fallback || fallback.index == null) return text;
    const i = fallback.index;
    return (
      <>
        {text.slice(0, i)}
        <Link
          href="/#membership"
          className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
        >
          {fallback[0]}
        </Link>
        {text.slice(i + fallback[0].length)}
      </>
    );
  }
  return (
    <>
      {text.slice(0, idx)}
      <Link
        href="/#membership"
        className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
      >
        {marker}
      </Link>
      {text.slice(idx + marker.length)}
    </>
  );
}

export function CommunityProgrammesSection() {
  const featured = communityProgrammes.items.find((item) => "imageSrc" in item && item.imageSrc);
  const others = communityProgrammes.items.filter((item) => item !== featured);

  return (
    <section
      id="community"
      className="border-t border-gold/15 bg-parchment-muted/50 py-16 sm:py-20"
      aria-labelledby="community-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <header className="max-w-3xl">
          <h2
            id="community-heading"
            className="font-display text-3xl font-semibold text-deep sm:text-4xl"
          >
            {communityProgrammes.sectionTitle}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-earth">
            {communityProgrammes.intro}
          </p>
        </header>

        {featured && "imageSrc" in featured && featured.imageSrc ? (
          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
            <figure className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-gold/20 bg-white p-1.5 shadow-md ring-1 ring-gold/10 lg:mx-0">
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-parchment-muted/40">
                <EventImageLightbox
                  src={featured.imageSrc}
                  alt={"imageAlt" in featured && featured.imageAlt ? featured.imageAlt : featured.title}
                  sizes="(max-width: 1024px) 24rem, 22rem"
                  className="object-contain object-center"
                  ariaLabelOpen={`Enlarge ${featured.title} poster`}
                />
              </div>
            </figure>
            <div className="min-w-0">
              <h3 className="font-display text-2xl font-semibold text-deep sm:text-3xl">
                {featured.title}
              </h3>
              <p className="mt-3 text-lg leading-relaxed text-earth" data-nosnippet>
                {featured.detail}
              </p>
              {"body" in featured && featured.body
                ? featured.body.map((line, index) => (
                    <div key={line}>
                      <p className="mt-3 text-base leading-relaxed text-earth" data-nosnippet>
                        {withDonationLinks(line)}
                      </p>
                      {index === 0 && "calendarSessions" in featured && featured.calendarSessions ? (
                        <div className="mt-5 max-w-xs">
                          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-gold-dim">
                            Save to your calendar
                          </p>
                          <div className="mt-4 flex flex-col gap-4">
                            {featured.calendarSessions.map((session) => {
                              const href = buildIcsDownloadUrl({
                                title: featured.title,
                                dateIso: session.dateIso,
                                time: session.time,
                                summary: session.summary,
                              });
                              if (!href) return null;
                              return (
                                <a
                                  key={session.dateIso}
                                  href={href}
                                  className="flex w-full items-center justify-center rounded-full bg-deep px-5 py-3 text-center text-sm font-semibold text-parchment shadow-sm ring-1 ring-parchment/15 transition hover:bg-deep/90 hover:ring-gold/40"
                                >
                                  {session.label}
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))
                : null}
            </div>
          </div>
        ) : null}

        <ul className="mt-10 grid gap-6 sm:grid-cols-2">
          {others.map((item) => (
            <li
              key={item.title}
              className="rounded-2xl border border-gold/25 bg-white/90 p-6 shadow-md ring-1 ring-gold/15 sm:p-7"
            >
              <h3 className="font-display text-xl font-semibold text-deep">
                {item.title}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-earth" data-nosnippet>
                {item.detail}
              </p>
              {item.detail.toLowerCase().includes("email") ? (
                <p className="mt-4 text-sm">
                  <a
                    href={`mailto:${visit.email}`}
                    className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
                  >
                    {visit.email}
                  </a>
                </p>
              ) : null}
            </li>
          ))}
        </ul>

        <p className="mt-10 text-center text-sm text-earth">
          <Link
            href={communityProgrammes.visitCtaHash}
            className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
          >
            {communityProgrammes.visitCtaLabel}
          </Link>
        </p>
      </div>
    </section>
  );
}
