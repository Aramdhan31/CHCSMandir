/**
 * CHCS website copy — single source of truth (aligned with chcstemple.org.uk; email uses @chcstemple.org).
 * Optional preview strip: set NEXT_PUBLIC_PREVIEW_BANNER in .env.local
 */

import { dayWithOrdinal, londonDateKey } from "@/lib/londonCalendar";
import { membershipFeeGbpForLondonKey } from "@/lib/memberships/sumupPayment";

export const previewBanner =
  process.env.NEXT_PUBLIC_PREVIEW_BANNER?.trim() || null;

export const site = {
  nameShort: "CHCS",
  nameFull: "Caribbean Hindu Cultural Society",
  tagline:
    "The UK’s first Caribbean Hindu organisation — a Hindu Temple in Brixton, South London, open to all generations and backgrounds, honouring diverse traditions and cultures while nurturing unity, inclusion, and spiritual growth for all.",
} as const;

/**
 * Navbar uses `public/logo.png` as shown.
 * Tab/bookmark icons: red Om from `logo-nav.png` via `npm run icons`.
 * Social link previews: mandir interior photo → `opengraph-image.jpg` (same script).
 */
export const brand = {
  /** Master asset: public/logo.png */
  logoSrc: "/logo.png",
  logoAlt: `${site.nameFull} — Om`,
  /** Ultra-short (e.g. legacy links); header uses site.nameFull */
  wordmark: site.nameShort,
  /** Browser tab, install name, Open Graph short line — icons from `npm run icons` */
  appName: "Caribbean Hindu Cultural Society",
} as const;

export const hero = {
  /** Visible cue under Om — full identity, not the short “CHCS Temple” label. */
  eyebrow: "Brixton · South London",
  /** Full line for metadata / accessibility; hero displays `titleLines` on two lines. */
  title: "Caribbean Hindu Cultural Society",
  titleLines: ["Caribbean Hindu", "Cultural Society"] as const,
  quote:
    "You are what you believe in — you become that which you believe you can become.",
  quoteCitation: "Bhagavad Gita 17.3",
  primaryCtaLabel: "See upcoming events",
  primaryCtaHash: "#events",
  /** Right column of the welcome row (original single hero image) */
  homeImageSrc: "/11062b_24f786a661694f83a7f9d210fd92c9e7~mv2.avif",
  homeImageAlt:
    "Photograph alongside the welcome message — CHCS community at the Temple",
  /** Gallery below the welcome row */
  templeGalleryTitle: "Our Temple",
  templeGalleryId: "temple",
  templeGalleryIntro:
    "The face of our Temple in Brixton and the sanctuary where we gather.",
  homeImages: [
    {
      src: "/temple-exterior.jpg",
      alt: "Front of the CHCS Temple — brick building and entrance at 16 Ostade Road, London SW2",
      label: "Front of the Temple",
      // Use contain so the full building (including bottom) is always visible.
      galleryImageClass: "object-contain object-center",
    },
    {
      src: "/temple-interior.jpg",
      alt: "Inside the CHCS Temple — wooden shrine canopy with Rama, Sita and Lakshmana, flower garlands, framed pictures and golden Om decorations",
      label: "Inside the Temple",
    },
  ] as const,
} as const;

/** One card on the home page events grid — add objects to `events.items` when you have dates */
export type SiteEventItem = {
  dateLabel: string;
  title: string;
  summary?: string;
  imageSrc?: string;
  /** Optional ISO date used for sorting / calendar links. */
  dateIso?: string;
  /** Optional local time (24h) `HH:MM` or `HH:MM:SS` (as returned by Supabase). */
  time?: string;
  href?: string;
  cta?: string;
  /** Optional link to membership / donations (e.g. when a poster mentions donations). */
  donateHref?: string;
  donateCta?: string;
};

/**
 * Titles reserved for events that are always generated on the site
 * (not managed in the admin Events UI).
 */
export const recurringEventTitles = {
  monthlySatsang: "Next Monthly Satsang",
  bhajanSatsang: "Next Bhajan Satsang",
} as const;

function getLondonYmd(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const get = (type: "year" | "month" | "day") =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");

  const year = get("year");
  const month = get("month"); // 1-12
  const day = get("day"); // 1-31
  return { year, month, day };
}

function utcNoonDate(year: number, monthIndex0: number, day: number) {
  return new Date(Date.UTC(year, monthIndex0, day, 12, 0, 0));
}

function firstSundayOfMonthUtcNoon(year: number, monthIndex0: number) {
  const first = utcNoonDate(year, monthIndex0, 1);
  const dow = first.getUTCDay(); // 0=Sun
  const offset = (7 - dow) % 7;
  return utcNoonDate(year, monthIndex0, 1 + offset);
}

function firstSaturdayOfMonthUtcNoon(year: number, monthIndex0: number) {
  const first = utcNoonDate(year, monthIndex0, 1);
  const dow = first.getUTCDay(); // 0=Sun ... 6=Sat
  const offset = (6 - dow + 7) % 7;
  return utcNoonDate(year, monthIndex0, 1 + offset);
}

function formatLondonEventDateLabel(dateUtcNoon: Date, timeLabel: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatToParts(dateUtcNoon);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  // e.g. "Sun 5th Apr 2026 · 11:00am"
  return `${get("weekday")} ${dayWithOrdinal(get("day"))} ${get("month")} ${get("year")} · ${timeLabel}`;
}

export function getNextMonthlySatsangEvent(now = new Date()): SiteEventItem {
  const { year, month, day } = getLondonYmd(now);
  const thisMonthIndex0 = month - 1;
  const todayUtcNoon = utcNoonDate(year, thisMonthIndex0, day);

  const thisMonthFirstSunday = firstSundayOfMonthUtcNoon(year, thisMonthIndex0);
  const mondayAfter = new Date(thisMonthFirstSunday.getTime());
  mondayAfter.setUTCDate(mondayAfter.getUTCDate() + 1);

  const target = todayUtcNoon >= mondayAfter
    ? firstSundayOfMonthUtcNoon(
        thisMonthIndex0 === 11 ? year + 1 : year,
        (thisMonthIndex0 + 1) % 12,
      )
    : thisMonthFirstSunday;

  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, "0");
  const d = String(target.getUTCDate()).padStart(2, "0");
  const icsParams = new URLSearchParams({
    title: "Monthly Satsang (CHCS)",
    date: `${y}-${m}-${d}`,
    time: "11:00",
    summary: "1st Sunday of every month. All are welcome.",
  });
  const href = `/events/ics?${icsParams.toString()}`;
  const dateIso = `${y}-${m}-${d}`;

  return {
    title: recurringEventTitles.monthlySatsang,
    dateLabel: formatLondonEventDateLabel(target, "11:00am"),
    summary: "1st Sunday of every month. All are welcome.",
    imageSrc: "/posters/monthly-satsang-portrait.jpg",
    dateIso,
    time: "11:00",
    href,
    cta: "Add to calendar",
    donateHref: "/#membership",
    donateCta: "Membership & donations",
  };
}

export function getNextBhajanSatsangEvent(now = new Date()): SiteEventItem {
  const { year, month, day } = getLondonYmd(now);
  const thisMonthIndex0 = month - 1;
  const todayUtcNoon = utcNoonDate(year, thisMonthIndex0, day);

  const thisMonthFirstSaturday = firstSaturdayOfMonthUtcNoon(year, thisMonthIndex0);
  const thisMonthSecondSaturday = new Date(thisMonthFirstSaturday.getTime());
  thisMonthSecondSaturday.setUTCDate(thisMonthSecondSaturday.getUTCDate() + 7);

  // Only mark ended the day after the event date (same convention as other cards).
  const mondayAfter = new Date(thisMonthSecondSaturday.getTime());
  mondayAfter.setUTCDate(mondayAfter.getUTCDate() + 2);

  const target = todayUtcNoon >= mondayAfter
    ? (() => {
        const nextMonthIndex0 = (thisMonthIndex0 + 1) % 12;
        const nextYear = thisMonthIndex0 === 11 ? year + 1 : year;
        const firstSat = firstSaturdayOfMonthUtcNoon(nextYear, nextMonthIndex0);
        const secondSat = new Date(firstSat.getTime());
        secondSat.setUTCDate(secondSat.getUTCDate() + 7);
        return secondSat;
      })()
    : thisMonthSecondSaturday;

  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, "0");
  const d = String(target.getUTCDate()).padStart(2, "0");
  const icsParams = new URLSearchParams({
    title: "Bhajan Satsang (CHCS)",
    date: `${y}-${m}-${d}`,
    time: "15:00",
    summary: "2nd Saturday of every month, 3pm–5pm. All are welcome.",
  });
  const href = `/events/ics?${icsParams.toString()}`;
  const dateIso = `${y}-${m}-${d}`;

  return {
    title: recurringEventTitles.bhajanSatsang,
    dateLabel: formatLondonEventDateLabel(target, "3:00pm"),
    summary: "2nd Saturday of every month, 3pm–5pm. All are welcome.",
    imageSrc: "/posters/bhajan-satsang-portrait.jpg",
    dateIso,
    time: "15:00",
    href,
    cta: "Add to calendar",
    donateHref: "/#membership",
    donateCta: "Membership & donations",
  };
}

function parseIsoDateForEvent(iso: string) {
  const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { y: Number(m[1]), monthIndex0: Number(m[2]) - 1, d: Number(m[3]) };
}

function normalizeRecurringTimeHHMM(raw: string, fallback: string): string {
  const t = (raw || "").trim() || fallback;
  const m = t.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!m) return fallback;
  return `${String(Number(m[1])).padStart(2, "0")}:${m[2]}`;
}

function formatTimeAmpmFromHHMM(hhmm: string): string {
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return hhmm;
  let h = Number(m[1]);
  const min = m[2];
  if (!Number.isFinite(h)) return hhmm;
  const ampm = h >= 12 ? "pm" : "am";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${min}${ampm}`;
}

/**
 * Build the Monthly Satsang home card for a specific calendar date (admin override).
 * Returns null if `dateIso` is not `YYYY-MM-DD`.
 */
export function buildMonthlySatsangSiteEventForDate(
  dateIso: string,
  eventTime: string | undefined,
): SiteEventItem | null {
  const p = parseIsoDateForEvent(dateIso);
  if (!p) return null;
  const target = utcNoonDate(p.y, p.monthIndex0, p.d);
  const timeNorm = normalizeRecurringTimeHHMM(eventTime ?? "", "11:00");
  const y = target.getUTCFullYear();
  const mo = String(target.getUTCMonth() + 1).padStart(2, "0");
  const d = String(target.getUTCDate()).padStart(2, "0");
  const dateIsoOut = `${y}-${mo}-${d}`;
  const icsParams = new URLSearchParams({
    title: "Monthly Satsang (CHCS)",
    date: dateIsoOut,
    time: timeNorm,
    summary: "1st Sunday of every month. All are welcome.",
  });
  return {
    title: recurringEventTitles.monthlySatsang,
    dateLabel: formatLondonEventDateLabel(target, formatTimeAmpmFromHHMM(timeNorm)),
    summary: "1st Sunday of every month. All are welcome.",
    imageSrc: "/posters/monthly-satsang-portrait.jpg",
    dateIso: dateIsoOut,
    time: timeNorm,
    href: `/events/ics?${icsParams.toString()}`,
    cta: "Add to calendar",
    donateHref: "/#membership",
    donateCta: "Membership & donations",
  };
}

/**
 * Build the Bhajan Satsang home card for a specific calendar date (admin override).
 */
export function buildBhajanSatsangSiteEventForDate(
  dateIso: string,
  eventTime: string | undefined,
): SiteEventItem | null {
  const p = parseIsoDateForEvent(dateIso);
  if (!p) return null;
  const target = utcNoonDate(p.y, p.monthIndex0, p.d);
  const timeNorm = normalizeRecurringTimeHHMM(eventTime ?? "", "15:00");
  const y = target.getUTCFullYear();
  const mo = String(target.getUTCMonth() + 1).padStart(2, "0");
  const d = String(target.getUTCDate()).padStart(2, "0");
  const dateIsoOut = `${y}-${mo}-${d}`;
  const icsParams = new URLSearchParams({
    title: "Bhajan Satsang (CHCS)",
    date: dateIsoOut,
    time: timeNorm,
    summary: "2nd Saturday of every month, 3pm–5pm. All are welcome.",
  });
  return {
    title: recurringEventTitles.bhajanSatsang,
    dateLabel: formatLondonEventDateLabel(target, formatTimeAmpmFromHHMM(timeNorm)),
    summary: "2nd Saturday of every month, 3pm–5pm. All are welcome.",
    imageSrc: "/posters/bhajan-satsang-portrait.jpg",
    dateIso: dateIsoOut,
    time: timeNorm,
    href: `/events/ics?${icsParams.toString()}`,
    cta: "Add to calendar",
    donateHref: "/#membership",
    donateCta: "Membership & donations",
  };
}

/**
 * The automatic next instance after `instance` (same rules as {@link getNextMonthlySatsangEvent}).
 * Used when the committee cancels the current “next” Sunday but the pattern continues.
 */
export function getMonthlySatsangFollowingAutomaticInstance(instance: SiteEventItem): SiteEventItem {
  if (!instance.dateIso) return instance;
  const p = parseIsoDateForEvent(instance.dateIso);
  if (!p) return instance;
  const sunday = utcNoonDate(p.y, p.monthIndex0, p.d);
  const mondayAfter = new Date(sunday.getTime());
  mondayAfter.setUTCDate(mondayAfter.getUTCDate() + 1);
  return getNextMonthlySatsangEvent(mondayAfter);
}

/**
 * The automatic next instance after `instance` (same rules as {@link getNextBhajanSatsangEvent}).
 */
export function getBhajanSatsangFollowingAutomaticInstance(instance: SiteEventItem): SiteEventItem {
  if (!instance.dateIso) return instance;
  const p = parseIsoDateForEvent(instance.dateIso);
  if (!p) return instance;
  const secondSat = utcNoonDate(p.y, p.monthIndex0, p.d);
  const anchor = new Date(secondSat.getTime());
  anchor.setUTCDate(anchor.getUTCDate() + 2);
  return getNextBhajanSatsangEvent(anchor);
}

export const events = {
  sectionTitle: "Upcoming events",
  /** Shown beside the section title while dated event cards are not on the site yet */
  comingSoonLabel: "Coming soon",
  intro: `All are welcome to our religious and cultural events at ${site.nameFull}, 16 Ostade Road, London SW2 2BB.`,
  /**
   * Clarifies CHCS event cards (with “add to calendar” links) vs the embedded Temple Google Calendar
   * (festival / observance dates that may not match on-the-day CHCS timings).
   */
  cardsCalendarHint:
    "Each card is published by CHCS: tap Add to calendar to download an invitation your phone or computer can open in its own calendar app (Apple, Google, Outlook, Samsung, etc.), with date, time, and the Temple address. The Temple's calendar further down is the shared Google calendar—you can subscribe for festival and observance listings; those entries sometimes follow traditional calendar dates rather than the posters above.",
  /** Shown when there are no `items` cards yet */
  comingSoonBody:
    "A short list of highlighted dates on this page is coming soon — scroll down for the live Temple Google Calendar.",
  /**
   * Full London **calendar** days **after** the event `dateIso` (`1` = first day after that date) for
   * which the card stays on the **main** grid as “Event ended”. From the **next** day it appears only
   * under **Previous events**. Example with `2`: days 1–2 after the event date on the main list; from
   * day 3 onward in the tab. Not stored in Supabase.
   */
  archiveGraceDaysAfterEventDate: 2,
  /** Collapsible panel below the main grid for archived past highlights. */
  previousEventsTitle: "Previous events",
  previousEventsIntro:
    "Older CHCS highlights (London dates). Posters are read-only here — use the Temple's calendar below for live dates.",
  /** Shown on the closed disclosure row for previous event posters. */
  previousEventsToggleHint:
    "Click or tap to open or close. Posters move here from the main list after a short “Event ended” grace period.",
  /** When the disclosure is open but nothing is archived yet (all ended cards still on the main grid). */
  previousEventsEmptyBody:
    "Nothing in this list yet. For two calendar days after an event’s London date it stays on the main cards as “Event ended”; from the third day onward it appears here.",
  items: [] as readonly SiteEventItem[],
} as const;

const TEMPLE_CALENDAR_ID =
  "c_72f9aa20aa90b2ece0e8029933ecaecf44be683b7e5e06554e06d8164d837c83@group.calendar.google.com";

/** Opens the Temple calendar in Google Calendar. */
export function getTempleCalendarOpenUrl(): string {
  return "https://calendar.google.com/calendar/u/0?cid=Y183MmY5YWEyMGFhOTBiMmVjZTBlODAyOTkzM2VjYWVjZjQ0YmU2ODNiN2U1ZTA2NTU0ZTA2ZDgxNjRkODM3YzgzQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20";
}

/** Adds the Temple calendar inside Google Calendar (account sign-in may be required). */
export function getTempleCalendarSubscribeUrl(): string {
  return `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(TEMPLE_CALENDAR_ID)}`;
}

/** Shared CHCS Temple calendar (hosted on Google; usable from Google, Apple, Outlook, etc.) */
export const templeCalendar = {
  embedTitle: "CHCS — the Temple's Google calendar",
  openLabel: "Open in Google Calendar",
  subscribeGoogleLabel: "Add with Google Calendar",
  /** Public iCal feed — same Temple dates in Apple Calendar, Outlook, Samsung, etc. */
  icalSubscribeLabel: "Apple, Outlook & other apps (.ics)",
  /** Same feed; often prompts Apple devices to subscribe in Calendar. */
  webcalAppleLabel: "Apple Calendar (webcal subscribe)",
  /** Short intro above the embed (Google’s own controls change month / view) */
  embedIntro:
    "Browse below — use the arrows to change month. Subscribe in Google Calendar or use the .ics / webcal links for Apple, Outlook, Samsung, and other apps.\n\n⚠️ This feed includes festival and observance listings (often traditional calendar dates). For a CHCS poster or service above, use Add to calendar on that card when you need our published time and address.",
} as const;

/** Optional: set `NEXT_PUBLIC_TEMPLE_CALENDAR_EMBED_SRC` in `.env.local` to override the iframe `src`. */
export function getTempleCalendarEmbedSrc(): string {
  const raw =
    process.env.NEXT_PUBLIC_TEMPLE_CALENDAR_EMBED_SRC?.trim() ??
    process.env.NEXT_PUBLIC_MANDIR_CALENDAR_EMBED_SRC?.trim();
  if (raw?.startsWith("https://")) return raw;
  const src = encodeURIComponent(TEMPLE_CALENDAR_ID);
  return `https://calendar.google.com/calendar/embed?height=600&wkst=1&bgcolor=%23faf6ef&ctz=Europe%2FLondon&src=${src}&mode=MONTH&color=%23C62828`;
}

/** Public iCal (.ics) URL for the Temple calendar — paste into Outlook “Internet calendar”, Apple “New calendar subscription”, etc. */
export function getTempleCalendarIcalUrl(): string {
  const id = encodeURIComponent(TEMPLE_CALENDAR_ID);
  return `https://calendar.google.com/calendar/ical/${id}/public/basic.ics`;
}

/** Same feed as `webcal://` — often opens the default calendar app to subscribe (try on iPhone/Mac). */
export function getTempleCalendarWebcalUrl(): string {
  const id = encodeURIComponent(TEMPLE_CALENDAR_ID);
  return `webcal://calendar.google.com/calendar/ical/${id}/public/basic.ics`;
}

export const aboutPageMeta = {
  path: "/about",
  documentTitle: "About us",
  breadcrumbHome: "Home",
  heroEyebrow: "Our Temple",
  description:
    "History and life of the Caribbean Hindu Cultural Society Temple — from 1959 to today at 16 Ostade Road, Brixton, London.",
} as const;

export const about = {
  sectionTitle: "About us",
  pageIntro:
    "Our Temple today and the journey from 1959 to a registered Place of Worship in Brixton.",
  /** Home #about — photo beside summary (file in /public) */
  homeImage: {
    src: "/temple-main-hall-2.jpg",
    alt: "CHCS Temple main hall — ornate wooden shrine with Rama, Sita, Lakshmana, flower garlands, framed pictures and golden Om decorations",
  },
  /** Home page — short version; full narrative lives on /about */
  homeSummaryParagraphs: [
    "The Caribbean Hindu Cultural Society (CHCS), based in South London, was the UK’s first Hindu organisation for promoting Hinduism and Hindu culture. Today we welcome everyone (open to every age and background) to religious and cultural events, including major festivals, delivered with full English translation and meaning ",
    "From the first meetings in 1959 and decades of fundraising, to buying and restoring our Ostade Road home and consecrating the Temple, members built a registered Place of Worship and a cohesive society. Membership is open to all, with benefits set out in our constitution.",
  ] as const,
  readMoreCta: "Read the full story",
  /**
   * Full /about page photo band — same building as elsewhere on the site, but a different layout
   * from the home “Our Temple” gallery strip (bento + captions, includes the community photo).
   */
  pageGallery: {
    title: "The Temple at Ostade Road",
    intro:
      "Photographs from our registered Place of Worship in Brixton — outside the Temple, main hall shrine, and the upstairs pooja room.",
    photos: [
      {
        src: "/temple-exterior.jpg",
        alt: "Front of the CHCS Temple — brick building and entrance at 16 Ostade Road, London SW2",
        caption: "Outside the Temple",
        /** Slightly less wide on md than 16/9 — less vertical squeeze — plus object-top for roofline */
        frameClass: "aspect-[4/3] sm:aspect-[4/3] md:aspect-[16/11]",
        imageClass: "object-contain object-top",
      },
      {
        mainHallStack: {
          hero: {
            src: "/temple-interior.jpg",
            alt:
              "CHCS Temple main hall — central shrine with maroon canopy, Rama, Sita and Lakshmana, flower garlands, framed deities and golden Om decorations",
          },
          bottomLeft: {
            src: "/temple-main-hall-1.jpg",
            alt: "CHCS Temple main hall — Radha and Krishna shrine",
          },
          bottomRight: {
            src: "/temple-main-hall-3.jpg",
            alt: "CHCS Temple main hall — Shiva and Parvati shrine",
          },
          caption: "Main hall shrine",
        },
      },
      {
        src: "/Upstairs Pooja room.JPEG",
        alt:
          "Upstairs pooja room at the CHCS Temple — ornate wooden shrine with Ram darbar (Rama, Sita, Lakshmana and Hanuman), Radha-Krishna, Durga with Saraswati, Ganesha, Shiva lingam and other deities",
        /** Wider-than-tall panorama — object-contain (below) avoids cropping edges. */
        frameClass: "aspect-[5/4] sm:aspect-[3/2] md:aspect-[16/10]",
        imageClass: "object-contain object-center",
        caption: "Upstairs Pooja Room",
        /** Secondary line under the caption — smaller bracketed detail on /about photo. */
        captionSub:
          "(historic Singhasan — Prana Pratishta, September 1985)",
        /** Names murtis below the photo — rich text with emphasis lives in AboutFullPage. */
        showMurtisLegend: true,
      },
    ] as const,
  },
  blocks: [
    {
      heading: "Our Temple today",
      paragraphs: [
        "The Caribbean Hindu Cultural Society, based in South London, was the UK’s first Hindu organisation for the promotion of Hinduism and Hindu culture.",
        "Over the years it has evolved as a cohesive society reaching out to the wider community, providing a range of cultural programmes and activities which anyone of any age and cultural background may attend.",
        "In 2000, the name of the Society was changed to “Caribbean Hindu Cultural Society”. The Temple was formally registered with Lambeth Council as a Place of Worship and as a place for the Solemnisation of Marriages on 30th January 2001.",
        "In addition to regular Sunday Havan (four Sundays per month) all Hindu festivals are celebrated with full English translation. The audience is encouraged to participate as and when appropriate under the guidance of the officiating Pandit.",
        "Membership to the society is open to all sections of the community and provides specific benefits as outlined in its constitution.",
      ],
    },
    {
      heading: "Our Temple's history",
      paragraphs: [
        "In May 1959, a group of young immigrants who came to the UK to further their academic and professional studies, held an inaugural meeting to establish a Hindu organisation in London. This was successfully achieved and they named it the “HINDU DHARMA SABHA”. In 1961, the name was changed to “CARIBBEAN HINDU SOCIETY”.",
        "From 1959 to 1972, Committee Meetings of the group were held in their rented living accommodation whilst AGM’s and major religious festivals such as Divali, were held either at Hammersmith or Lambeth Town Hall.",
        "In 1966 the first Constitution of the Society was prepared and in 1967 it was approved by the Charity Commission and Charity status obtained. Fund raising to purchase a building was seen as a priority and in 1967, chartered flights to Guyana were organised. These proved to be very popular and therefore successful. However, in 1969 this operation had to cease because Charity Law did not permit permanent trading. By this time the management committee had acquired £11,000.00 for the purchase of a building.",
        "In 1972 a bid of £6,500.00 cash was made for the purchase of 16 Ostade Road. The building was last used by the Federation of Boys Scouts Incorporated but when it was obtained, it was in a derelict state and almost completely destroyed by fire some time previously .Refurbishment was started by the members. In 1978 a successful grant application was made to Lambeth Council and in 1982 building works were completed and the Temple became fully operational.",
        "In September 1983, the Singhasan in the upstairs Pooja room was commissioned and Murti Prana Pratishta (installation) performed on 22nd September 1985. The Singhasan in the main hall was commissioned on 26th August 1987 and Prana Pratishta for the first set of Murtis was performed on 3rd April 2008 and on 15th August 2010 for the second set.",
      ],
    },
  ],
} as const;

export const people = {
  sectionTitle: "Our people",
  paragraphs: [
    "Volunteers play a vital role in the service of the Temple, dedicating their time and energy without any financial compensation. Their selfless contributions help maintain the Temple's operations, support community events, and foster a welcoming environment for all visitors.",
    "These individuals often bring diverse skills and a shared passion for the Temple's mission, creating a strong sense of community and belonging. They not only enrich the Temple's activities but inspire others to get involved and give back.",
  ],
} as const;

export const leadership = {
  sectionTitle: "Executive Committee & Pandits",
  intro: "Caribbean Hindu Cultural Society Executive Committee (Managing Trustees)",
  patronsHeading: "Patrons",
  patrons: [
    "The Lord Alli",
    "Shree Laleshwar Singh (former High Commissioner for Guyana)",
  ],
  /** Privacy: keep data in code, but don't display committee names publicly yet. */
  showExecutiveNames: false,
  showCommitteeNames: false,
  showAdminNames: false,
  executiveTitle: "Executive committee",
  roles: [
    { role: "President", name: "Sri Khublall Lochan" },
    { role: "Vice President", name: "Srimati Cheetra Singh" },
    { role: "Secretary", name: "Srimati Sunita (Devi) Lochan" },
    { role: "Treasurer", name: "Srimati Cheetra Singh" },
    { role: "Organising Secretary", name: "Srimati Rose Alli" },
    { role: "Publicity Officer", name: "Sri Devin Singh" },
    {
      role: "Sampark (Social Media & Tech)",
      name: "Arjun Ramdhan",
      subtitle: "NHSF(UK) National Hindu Student Forum",
    },
  ],
  committeeHeading: "Committee members",
  committeeMembers: [
    "Srimati Rhia Alli",
    "Sri Laleshwar Singh",
    "Srimati Kashena Mohadawoo",
    "Sri Nain Singh",
  ],
  adminHeading: "Administrative staff",
  adminMembers: [
    "Srimati Lalita Nagawa — Committee Member",
    "Sri Mohan Lall — Committee Member",
  ],
  priestsTitle: "Pandits",
  priestsCurrent: [
    {
      role: "Current Pandit",
      name: "Pt. Bhisham Dindyal",
      imageSrc: "/Pt Bisham.jpeg",
      imageAlt: "Pt. Bhisham Dindyal — current pandit at CHCS Temple",
    },
  ],
  pastHeading: "Past pandits",
  pastPriests: [
    {
      years: "2019 – 2021",
      name: "Pt. Bish Persaud",
      imageSrc: "/Pandit Bish.webp",
      imageAlt: "Pt. Bish Persaud — past pandit at CHCS Temple",
    },
    {
      years: "2014 – 2019",
      name: "Pt. Jai Ramrattan",
      imageSrc: "/Pt Jai Ramrattan.png",
      imageAlt: "Pt. Jai Ramrattan — past pandit at CHCS Temple",
    },
    {
      years: "2003 – 2014",
      name: "Pt. R. Sankar",
      imageSrc: "/Pt R Sankar.png",
      imageAlt: "Pt. R. Sankar — past pandit at CHCS Temple",
      imageClass: "origin-center scale-[1.65] object-cover object-[50%_12%]",
    },
    {
      years: "1972 – 2003",
      name: "Pt. H. Tiwari",
      imageSrc: "/Pandit T.png",
      imageAlt: "Pt. H. Tiwari — past pandit at CHCS Temple",
      imageClass: "origin-center scale-[1.25] object-cover object-[65%_35%]",
    },
    { years: "1962 – 1972", name: "Pt. R. Maharaj" },
    {
      years: "1959 – 1962",
      name: "Pt. H. Tiwari",
      imageSrc: "/Pandit T.png",
      imageAlt: "Pt. H. Tiwari — past pandit at CHCS Temple",
      imageClass: "origin-center scale-[1.25] object-cover object-[65%_35%]",
    },
    {
      years: "—",
      name: "Pt. Baburam",
      imageAlt: "Pt. Baburam — past pandit at CHCS Temple",
    },
  ],
} as const;

export const leadershipPageMeta = {
  path: "/executive-committee",
  breadcrumbHome: "Home",
  documentTitle: "Executive Committee & Pandits",
  heroEyebrow: "Governance & sewa",
} as const;

/** Home page: only president, secretary, and current pandit — link to full page for the rest */
export const homeLeadership = {
  sectionTitle: "Leadership & spiritual guidance",
  intro:
    "Our Temple is run by Managing Trustees, elected every two years, and served by our elected Pandit. View the current Pandit here, or see previous Pandits on the full page.",
  ctaLabel: "View previous pandits",
  ctaHref: leadershipPageMeta.path,
} as const;

export function getLeadershipHomeSpotlights() {
  const president = leadership.roles.find((r) => r.role === "President");
  const secretary = leadership.roles.find((r) => r.role === "Secretary");
  const pandit = leadership.priestsCurrent.find((p) => p.role === "Current Pandit");
  if (!president || !secretary || !pandit) {
    throw new Error("home leadership spotlight: missing President, Secretary, or Current Pandit");
  }
  return { president, secretary, pandit };
}

export const communityProgrammes = {
  sectionTitle: "Community programmes",
  intro:
    "Alongside religious and cultural events, the Temple hosts regular activities open to the wider community.",
  items: [
    {
      title: "Wednesday Club for Seniors",
      detail: "Every Wednesday, 11:00am – 2:00pm.",
      /** Extra lines under the short detail (home Community programmes section). */
      body: [
        "The first session back is Wednesday 3rd February 2027.",
        "Everyone is welcome — singing and music, discussions and lectures, and time with friends.",
        "Tea & biscuits, then a two-course vegetarian meal at 1:00pm (£5 per person). Donations are always welcome — see Membership & donations.",
      ],
      imageSrc: "/posters/wednesday-club-portrait.jpg",
      imageAlt:
        "Wednesday Club for Seniors poster — first session back Wednesday 3rd February 2027, then every Wednesday 11am–2pm at 16 Ostade Road, with tea, biscuits and a £5 vegetarian meal",
      calendarSessions: [
        {
          label: "Add to calendar",
          dateIso: "2027-02-03",
          time: "11:00",
          summary: "Wednesday Club for Seniors, 11:00am–2:00pm. First session back.",
        },
      ],
    },
    {
      title: "School visits",
      detail: "Wednesdays, 10:30am – 11:30am (email to book a slot).",
    },
    {
      title: "Hall hire",
      detail: "Email for more details.",
    },
  ],
  visitCtaLabel: "Directions, map & contact",
  visitCtaHash: "#visit",
} as const;

export const visit = {
  sectionTitle: "Visit us",
  servicesHeading: "Services",
  addressLabel: "Address",
  addressLines: ["16 Ostade Road", "London, SW2 2BB"],
  directionsHeading: "Getting here",
  directionsIntro:
    "We’re in Brixton, South London. Use the map for the exact pin — these are the nearest public transport options.",
  directions: {
    walkingHint: "5–8 minute walk from Brixton Station.",
    bestRoutesHeading: "Best routes to get here",
    bestRoutes: [
      { from: "From Croydon", how: "109 or 250 → Brixton Hill (get off at New Park Road)" },
      { from: "From Central London", how: "133, 59, 159 → Brixton Hill (get off at New Park Road)" },
      { from: "From South London", how: "45 or 333 → Brixton Hill (get off at New Park Road)" },
    ],
    trainsLabel: "Nearest stations",
    trains: [
      "Brixton Station (Victoria line + National Rail)",
      "Loughborough Junction (National Rail)",
    ],
    busesLabel: "Buses nearby",
    buses: [
      {
        route: "45",
        href: "https://tfl.gov.uk/bus/route/45/",
        note: "towards Camberwell Green",
      },
      {
        route: "109",
        href: "https://tfl.gov.uk/bus/route/109/",
        note: "towards Brixton",
      },
      {
        route: "250",
        href: "https://tfl.gov.uk/bus/route/250/",
        note: "towards Brixton",
      },
      {
        route: "133",
        href: "https://tfl.gov.uk/bus/route/133/",
        note: "towards Central London (via Brixton)",
      },
      {
        route: "333",
        href: "https://tfl.gov.uk/bus/route/333/",
        note: "towards Central London (via Brixton)",
      },
      {
        route: "59",
        href: "https://tfl.gov.uk/bus/route/59/",
        note: "towards Brixton",
      },
      {
        route: "159",
        href: "https://tfl.gov.uk/bus/route/159/",
        note: "towards Brixton",
      },
      { route: "3", href: "https://tfl.gov.uk/bus/route/3/" },
      { route: "2", href: "https://tfl.gov.uk/bus/route/2/" },
      { route: "415", href: "https://tfl.gov.uk/bus/route/415/" },
    ],
    liveBusesLabel: "Check live buses",
    liveBusesHref: "https://tfl.gov.uk/modes/buses/",
    drivingLabel: "Driving & parking",
    driving:
      "Parking on Ostade Road is restricted on weekdays between 12–2pm; weekends are often free. Restrictions change — check the Lambeth parking map before you travel and allow extra time.",
    parkingMap: {
      templeLat: 51.461389,
      templeLng: -0.118028,
      zoom: 18,
      baseUrl: "https://streets.appyway.com/lambeth",
    },
    parkingRestrictionsLabel: "Lambeth parking restrictions map",
  },
  phoneLabel: "Phone number",
  phoneDisplay: "+44 (0)20 8674 0755",
  phoneHref: "tel:+442086740755",
  emailLabel: "Email",
  email: "om@chcstemple.org",
  membershipHeading: "CHCS Membership & donations",
  /**
   * `{fee}` is replaced with the active membership amount (London date).
   */
  membershipParagraphs: [
    "Join us in supporting the Temple with a yearly membership of just £{fee}. Your contribution will help us maintain our community and continue our important work. Together, we can make a difference and ensure the Temple remains a welcoming space for all.",
    "The membership fee will change to £20 per person from 1st January 2027.",
    "This payment form is only for membership and donations. For a visit, a group booking, a tourist company, or any other question, use Contact us further down this page or email om@chcstemple.org.",
    "Thank you for your support!",
  ],
  membershipPaymentLabel: "Pay membership / donate",
  /** Shown on the payment form so it is not used as a general enquiry form. */
  membershipFormOnlyNotice:
    "This form is only for paying membership or making a donation. It is not a general enquiry form.",
  membershipFormOnlyContactLead:
    "Visitors, groups, tourist companies, and anyone with another question should use",
  membershipFormOnlyContactLink: "Contact us",
  membershipFormOnlyContactTail: "further down this page.",
  /**
   * Membership fee + SumUp links (Europe/London calendar):
   * - until 31 Dec 2026 → £15 / QEJNK88O
   * - from 1 Jan 2027 (no expiry) → £20 / QIPMOMSK
   * Prefer `getMembershipFeeGbp()` / `getMembershipPaymentUrl()`.
   */
  membershipFeeGbpUntil2027: 15,
  membershipFeeGbpFrom2027: 20,
  membershipPaymentUrlUntil2027: "https://pay.sumup.com/r/s/QEJNK88O",
  membershipPaymentUrlFrom2027: "https://pay.sumup.com/r/s/QIPMOMSK",
  /**
   * SumUp reusable **open-amount** link for **donation-only**
   * (payer types the amount — we show the exact figure on our form first).
   * Membership and membership+donation use `getMembershipPaymentUrl()` (£15 / £20 by year).
   */
  donationPaymentUrl: "https://pay.sumup.com/r/s/QYLX68M8",
  membershipPaymentNote: "Secure online payment (SumUp).",
  contactFormHeading: "For any enquiries please contact us",
  formLabels: {
    firstName: "First name",
    lastName: "Last name",
    email: "Email",
    subject: "Subject",
    message: "Message",
    messagePlaceholder: "Type your message here…",
    submit: "Send message",
    submitting: "Sending…",
  },
  formThankYou: "Thank you — your message has been sent.",
  formSuccessBody:
    "We have emailed a confirmation to the address you entered. If it is not in your inbox within a few minutes, check Junk or Spam and mark it as Not spam so future messages from CHCS Temple are not filtered. The Temple team has also been notified at om@chcstemple.org and will reply when they can.",
  formSendAnotherLabel: "Send another message",
} as const;

const MEMBERSHIP_SWITCH_LONDON_YMD = 20270101;

/** Active membership fee for the London calendar day (switches 1 Jan 2027 with SumUp). */
export function getMembershipFeeGbp(now = new Date()): number {
  return membershipFeeGbpForLondonKey(londonDateKey(now));
}

/** Active SumUp membership link for the London calendar day (switches 1 Jan 2027). */
export function getMembershipPaymentUrl(now = new Date()): string {
  return londonDateKey(now) >= MEMBERSHIP_SWITCH_LONDON_YMD
    ? visit.membershipPaymentUrlFrom2027
    : visit.membershipPaymentUrlUntil2027;
}

/** Donation-only SumUp open-amount link (falls back to membership link if unset). */
export function getDonationPaymentUrl(now = new Date()): string {
  const open = visit.donationPaymentUrl.trim();
  return open || getMembershipPaymentUrl(now);
}

const MEMBERSHIP_FEE_WILL_CHANGE =
  "The membership fee will change to £20 per person from 1st January 2027.";
const MEMBERSHIP_FEE_HAS_CHANGED =
  "The membership fee has changed to £20 per person from 1st January 2027.";

/** Membership intro paragraphs with the active £ fee filled in. */
export function getMembershipParagraphs(now = new Date()): string[] {
  const fee = String(getMembershipFeeGbp(now));
  const beforeChange = londonDateKey(now) < MEMBERSHIP_SWITCH_LONDON_YMD;
  return visit.membershipParagraphs.map((p) => {
    const sentence =
      p === MEMBERSHIP_FEE_WILL_CHANGE && !beforeChange ? MEMBERSHIP_FEE_HAS_CHANGED : p;
    return sentence.replaceAll("{fee}", fee);
  });
}

export const footer = {
  /** Short label (e.g. Connect section) */
  facebookLabel: "Facebook",
  /** Footer link — formal wording */
  officialFacebookLabel: "Official Facebook page",
  rightsReserved: "All rights reserved.",
  facebookUrl: "https://www.facebook.com/CHCSLondon/",
  builtByName: "Arjun Ramdhan",
  builtByUrl: "https://arpk.vercel.app/",
  builtByRoles: "Publicity & community Engagement Officer",
} as const;

/**
 * Charity / legal disclosures for the footer and legal pages.
 * Source: Charity Commission register + temple door plaque.
 * Organisation type is an unincorporated registered charity (not a limited company).
 */
export const charityLegal = {
  registeredName: "The Caribbean Hindu Cultural Society",
  workingName: "Caribbean Hindu Cultural Society",
  alsoKnownAs: [
    "CHCS",
    "CHCS Temple",
    "CHCS Mandir",
    "C H S",
    "The Caribbean Hindu Society",
  ] as const,
  charityNumber: "249559",
  registerUrl:
    "https://register-of-charities.charitycommission.gov.uk/en/charity-search/-/charity-details/249559",
  registered: "21 September 1967",
  regulator: "Charity Commission for England and Wales",
  organisationType: "Registered charity (England and Wales)",
  registeredOfficeLines: [
    "Caribbean Hindu Cultural Society",
    "16 Ostade Road",
    "Brixton Hill",
    "London SW2 2BB",
  ] as const,
  /** Primary Temple contact used on this website / SumUp profile. */
  phoneDisplay: "+44 (0)20 8674 0755",
  phoneHref: "tel:+442086740755",
  /**
   * Number currently shown on the Charity Commission contact page (may be older).
   * Trustees should update the register if this number is no longer in use.
   */
  commissionPhoneDisplay: "+44 (0)20 8645 9684",
  commissionPhoneHref: "tel:+442086459684",
  email: "om@chcstemple.org",
  /** Public website domain (this site / plaque / Charity Commission). */
  websiteDomain: "chcstemple.org.uk",
  plaqueImageSrc: "/charity-plaque.jpg",
  plaqueImageAlt:
    "Gold plaque at the Temple entrance — Caribbean Hindu Cultural Society, 16 Ostade Road, Brixton Hill, London SW2 2BB, www.chcstemple.org.uk, Registered Charity No 249559",
  footerStatusLine:
    "A registered charity in England and Wales · Charity number 249559",
  privacyPath: "/privacy",
  accessibilityPath: "/accessibility",
  legalPath: "/legal",
} as const;

/** Facebook strip on the home page (map lives under Visit us). */
export const connect = {
  sectionTitle: "Facebook",
  intro:
    "Day-to-day news, festival photos and event reminders are shared on our Facebook page first.",
  facebook: {
    heading: "CHCS on Facebook",
    ctaBody:
      "Embedded timelines on websites are only a preview and often show the same few posts. For our full page — everything we have published — use the button below.",
    ctaButton: "Open our Facebook page",
  },
  map: {
    heading: "Visit the Temple",
    /** One line before the first interaction so the page can scroll past the embed */
    mapOverlayCta: "Click or tap to use the map",
    openInMapsLabel: "Open in Google Maps",
    /** Plain Google Maps link (same location as the embed) */
    openInMapsUrl:
      "https://www.google.com/maps/search/?api=1&query=16+Ostade+Road%2C+London+SW2+2BB",
  },
} as const;

/**
 * Google Maps iframe `src`. Optional: paste the full embed URL from Google Maps
 * (Share → Embed a map) into `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_SRC` in `.env.local`.
 */
/** Lambeth Streets (AppyWay) — parking layer, zoomed to Ostade Road via Leaflet hash. */
export function getLambethParkingMapUrl(): string {
  const p = visit.directions.parkingMap;
  const query = new URLSearchParams({ restrictions: "parking" });
  return `${p.baseUrl}?${query}#${p.zoom}/${p.templeLat}/${p.templeLng}`;
}

export function getGoogleMapsEmbedSrc(): string {
  const raw = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_SRC?.trim();
  if (raw?.startsWith("https://")) return raw;
  const q = encodeURIComponent(
    "16 Ostade Road, London SW2 2BB, United Kingdom",
  );
  return `https://www.google.com/maps?q=${q}&hl=en&z=17&output=embed`;
}

/**
 * Meta Page Plugin iframe `src` for {@link footer.facebookUrl}.
 * Width is capped at 500px (Meta’s documented plugin maximum).
 *
 * Optional: `NEXT_PUBLIC_FACEBOOK_PAGE_PLUGIN_APP_ID` (digits only) if the embed requires an App ID.
 */
export function getFacebookPagePluginSrc(options?: {
  width?: number;
  height?: number;
}): string {
  const pageUrl = footer.facebookUrl.replace(/\/?$/, "/");
  const href = encodeURIComponent(pageUrl);
  const width = Math.min(500, Math.max(180, options?.width ?? 500));
  const height = Math.min(2000, Math.max(70, options?.height ?? 560));
  const appId = process.env.NEXT_PUBLIC_FACEBOOK_PAGE_PLUGIN_APP_ID?.trim();
  let url =
    `https://www.facebook.com/plugins/page.php?href=${href}` +
    `&tabs=timeline&width=${width}&height=${height}` +
    `&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`;
  if (appId && /^\d+$/.test(appId)) {
    url += `&appId=${encodeURIComponent(appId)}`;
  }
  return url;
}
