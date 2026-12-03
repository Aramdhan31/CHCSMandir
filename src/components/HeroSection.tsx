import Image from "next/image";
import { Noto_Serif_Devanagari } from "next/font/google";
import { hero, site } from "@/content/site";

const omDisplay = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  weight: ["600"],
  display: "swap",
});

/** First screen below sticky header — fills the viewport on phones through large desktops. */
const heroViewportClass =
  "flex min-h-[calc(100svh-var(--site-header-height,4.75rem))] flex-col justify-center";

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-deep bg-grain text-parchment"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_75%_at_50%_-5%,rgba(72,52,42,0.55)_0%,transparent_58%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-18%,rgba(184,134,11,0.32),transparent_52%)]"
        aria-hidden
      />

      <div
        className={`relative mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-6 lg:py-8 ${heroViewportClass}`}
      >
        <div className="mx-auto mb-3 max-w-full shrink-0 select-none text-center sm:mb-4 lg:mb-5 lg:mt-3 xl:mt-4">
          <p
            className={`${omDisplay.className} mx-auto leading-none tracking-tight text-gold [text-shadow:0_0_48px_rgba(212,160,23,0.4),0_4px_24px_rgba(0,0,0,0.35)] text-[2.75rem] sm:text-6xl sm:leading-none md:text-7xl lg:text-[6.5rem] xl:text-[7.5rem]`}
            role="img"
            aria-label="Om"
          >
            ॐ
          </p>
          <p
            className="mt-1.5 text-center font-display text-[0.6rem] font-medium uppercase tracking-[0.28em] text-gold/80 sm:mt-2 sm:text-sm sm:tracking-[0.38em]"
            aria-label="C.H.C.S"
          >
            C.H.C.S
          </p>
        </div>

        <div className="grid min-h-0 flex-1 items-center gap-5 sm:gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="min-w-0 max-w-2xl text-left lg:max-w-3xl">
            <div className="min-w-0 max-w-full text-left">
              <p className="mb-2 font-display text-[0.7rem] font-medium uppercase tracking-[0.18em] text-gold sm:mb-3 sm:text-sm sm:tracking-[0.2em]">
                {hero.eyebrow}
              </p>
              <h1 className="max-w-full font-display text-[1.45rem] font-bold leading-[1.12] tracking-tight sm:text-4xl sm:leading-[1.12] md:text-5xl">
                <span className="block">{hero.titleLines[0]}</span>
                <span className="block">{hero.titleLines[1]}</span>
              </h1>
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-snug text-parchment line-clamp-3 sm:mt-4 sm:line-clamp-none sm:text-lg sm:leading-relaxed lg:text-xl">
              {site.tagline}
            </p>
            <blockquote className="mt-4 hidden max-w-2xl border-l-4 border-gold pl-4 sm:mt-6 sm:block sm:pl-5 lg:mt-8 lg:pl-6">
              <p className="font-display text-base italic text-parchment sm:text-xl lg:text-2xl">
                &ldquo;{hero.quote}&rdquo;
              </p>
              <cite className="mt-2 block text-xs not-italic text-gold/90 sm:mt-3 sm:text-sm">
                {hero.quoteCitation}
              </cite>
            </blockquote>
            <a
              href={hero.primaryCtaHash}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-deep shadow-lg transition hover:bg-saffron sm:mt-7 sm:w-auto lg:mt-8"
            >
              {hero.primaryCtaLabel}
            </a>
          </div>

          <div className="relative mx-auto w-full max-w-md min-w-0 lg:mx-0 lg:max-w-none lg:justify-self-end">
            <div
              className="relative mx-auto h-[min(30svh,13.5rem)] w-full overflow-hidden rounded-2xl border border-gold/30 bg-deep shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] ring-1 ring-parchment/10 sm:h-[min(36svh,18rem)] lg:h-[min(44svh,24rem)] lg:max-w-[30rem] xl:h-[min(48svh,28rem)] xl:max-w-[32rem]"
            >
              <Image
                src={hero.homeImageSrc}
                alt={hero.homeImageAlt}
                fill
                priority
                quality={92}
                sizes="(max-width: 640px) 100vw, (max-width: 1023px) 28rem, 32rem"
                className="object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep/10 via-transparent to-transparent"
                aria-hidden
              />
            </div>
          </div>
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-20 lg:pb-24">
        <div
          id={hero.templeGalleryId}
          className="border-t border-gold/20 pt-12 sm:pt-16 lg:pt-20"
        >
          <h2 className="font-display text-2xl font-semibold tracking-tight text-parchment sm:text-3xl">
            <span className="text-gold">{hero.templeGalleryTitle}</span>
          </h2>
          <p className="mt-2 max-w-2xl text-parchment-muted">
            {hero.templeGalleryIntro}
          </p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-6 lg:gap-8">
            {hero.homeImages.map((photo, index) => {
              const frameClass =
                "galleryFrameClass" in photo &&
                typeof photo.galleryFrameClass === "string"
                  ? photo.galleryFrameClass
                  : "aspect-[16/10] sm:aspect-[4/5] lg:aspect-[4/3]";
              const imageClass =
                "galleryImageClass" in photo &&
                typeof photo.galleryImageClass === "string"
                  ? photo.galleryImageClass
                  : "object-cover object-center";
              const letterbox = imageClass.includes("contain");
              return (
                <figure key={photo.src} className="m-0">
                  <div
                    className={`relative max-h-[52vh] overflow-hidden rounded-2xl border border-gold/30 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] ring-1 ring-parchment/10 lg:max-h-[22rem] xl:max-h-[24rem] ${frameClass} ${letterbox ? "bg-deep/40" : ""}`}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      priority={index === 0}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"
                      className={imageClass}
                    />
                    {!letterbox ? (
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep/45 via-transparent to-deep/15"
                        aria-hidden
                      />
                    ) : null}
                  </div>
                  <figcaption className="mt-2 text-center text-xs font-medium text-gold/85 sm:text-sm">
                    {photo.label}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
