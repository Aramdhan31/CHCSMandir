import type { SiteEventItem } from "@/content/site";
import {
  events,
  buildBhajanSatsangSiteEventForDate,
  buildMonthlySatsangSiteEventForDate,
  getBhajanSatsangFollowingAutomaticInstance,
  getMonthlySatsangFollowingAutomaticInstance,
  getNextMonthlySatsangEvent,
  getNextBhajanSatsangEvent,
  getTempleCalendarEmbedSrc,
  getTempleCalendarIcalUrl,
  getTempleCalendarOpenUrl,
  getTempleCalendarSubscribeUrl,
  getTempleCalendarWebcalUrl,
  templeCalendar,
  recurringEventTitles,
} from "@/content/site";
import { fetchPublishedSupabaseEvents, fetchPublishedRecurringSettings } from "@/lib/events/fetchPublished";
import { isEventEndedLondon, daysAfterEventLondon } from "@/lib/events/londonEventEnd";
import type { PublishedRecurringSetting } from "@/lib/events/types";
import { EventPosterCard } from "@/components/EventPosterCard";
import { ScrollSafeIframe } from "@/components/ScrollSafeIframe";

function resolveRecurringHomeCard(
  computedAutomatic: SiteEventItem,
  settings: PublishedRecurringSetting | undefined,
  buildManual: (iso: string, time?: string) => SiteEventItem | null,
  followingAutomatic: (instance: SiteEventItem) => SiteEventItem,
): SiteEventItem | null {
  if (!settings) return computedAutomatic;
  if (settings.hidden_from_site) return null;
  if (!settings.use_automatic_next) {
    const iso = settings.override_event_date?.trim();
    if (!iso) return computedAutomatic;
    const t = settings.override_event_time?.trim() || undefined;
    const manual = buildManual(iso, t);
    if (!manual) return computedAutomatic;
    if (isEventEndedLondon(manual)) return computedAutomatic;
    return manual;
  }

  const skipIso = settings.skip_occurrence_date?.trim();
  if (
    skipIso &&
    computedAutomatic.dateIso &&
    skipIso === computedAutomatic.dateIso
  ) {
    return followingAutomatic(computedAutomatic);
  }
  return computedAutomatic;
}

function isArchivedToPrevious(ev: { dateIso?: string }) {
  if (!isEventEndedLondon(ev)) return false;
  const d = daysAfterEventLondon(ev.dateIso);
  if (d === null) return false;
  return d > events.archiveGraceDaysAfterEventDate;
}

function isOnMainGrid(ev: { dateIso?: string }) {
  if (!isEventEndedLondon(ev)) return true;
  const d = daysAfterEventLondon(ev.dateIso);
  if (d === null) return true;
  return d <= events.archiveGraceDaysAfterEventDate;
}

export async function EventsSection() {
  const [remoteItemsRaw, recurringSettings] = await Promise.all([
    fetchPublishedSupabaseEvents(),
    fetchPublishedRecurringSettings(),
  ]);
  const remoteItems = remoteItemsRaw.filter(
    (ev) =>
      ev.title !== recurringEventTitles.monthlySatsang &&
      ev.title !== recurringEventTitles.bhajanSatsang,
  );
  const recurringMonthly = resolveRecurringHomeCard(
    getNextMonthlySatsangEvent(),
    recurringSettings.monthly_satsang,
    buildMonthlySatsangSiteEventForDate,
    getMonthlySatsangFollowingAutomaticInstance,
  );
  const recurringBhajan = resolveRecurringHomeCard(
    getNextBhajanSatsangEvent(),
    recurringSettings.bhajan_satsang,
    buildBhajanSatsangSiteEventForDate,
    getBhajanSatsangFollowingAutomaticInstance,
  );
  const cardItemsRaw = [
    ...(recurringMonthly ? [recurringMonthly] : []),
    ...(recurringBhajan ? [recurringBhajan] : []),
    ...remoteItems,
    ...events.items,
  ];

  const cardItems = [...cardItemsRaw].sort((a, b) => {
    const ad = a.dateIso?.trim() || "";
    const bd = b.dateIso?.trim() || "";
    if (ad && bd) {
      const c = ad.localeCompare(bd);
      if (c !== 0) return c;
      const at = a.time?.trim() || "";
      const bt = b.time?.trim() || "";
      return at.localeCompare(bt);
    }
    if (ad) return -1;
    if (bd) return 1;
    return a.title.localeCompare(b.title);
  });

  const mainGridItems = cardItems.filter(isOnMainGrid).sort((a, b) => {
    const aEnded = isEventEndedLondon(a);
    const bEnded = isEventEndedLondon(b);
    if (aEnded !== bEnded) return aEnded ? 1 : -1;

    const ad = a.dateIso?.trim() || "";
    const bd = b.dateIso?.trim() || "";
    if (ad && bd) {
      const c = ad.localeCompare(bd);
      if (c !== 0) return c;
      const at = a.time?.trim() || "";
      const bt = b.time?.trim() || "";
      return at.localeCompare(bt);
    }
    if (ad) return -1;
    if (bd) return 1;
    return a.title.localeCompare(b.title);
  });

  const previousItems = cardItems
    .filter(isArchivedToPrevious)
    .sort((a, b) => {
      const ad = a.dateIso?.trim() || "";
      const bd = b.dateIso?.trim() || "";
      if (ad && bd) {
        const c = bd.localeCompare(ad);
        if (c !== 0) return c;
        const at = a.time?.trim() || "";
        const bt = b.time?.trim() || "";
        return bt.localeCompare(at);
      }
      if (ad) return -1;
      if (bd) return 1;
      return b.title.localeCompare(a.title);
    });

  const hasMainGrid = mainGridItems.length > 0;
  const hasPrevious = previousItems.length > 0;
  const hasAnyEvents = hasMainGrid || hasPrevious;
  const embedSrc = getTempleCalendarEmbedSrc();
  const calendarIntroParts = templeCalendar.embedIntro
    .split(/\n\s*\n/g)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <section id="events" className="border-t border-gold/15 bg-parchment py-12 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <header className="mb-8 max-w-3xl sm:mb-10">
          <div className="flex flex-wrap items-baseline gap-3 gap-y-2">
            <h2 className="font-display text-2xl font-semibold text-deep sm:text-4xl">
              {events.sectionTitle}
            </h2>
            {!hasAnyEvents ? (
              <span className="inline-flex items-center rounded-full border border-gold/35 bg-gold/15 px-3 py-1 font-display text-xs font-semibold uppercase tracking-wide text-gold-dim">
                {events.comingSoonLabel}
              </span>
            ) : null}
          </div>
          <p className="mt-4 text-lg text-earth">{events.intro}</p>
          {/* data-nosnippet: keep weekly hours out of Google search result text */}
          <p className="mt-2 text-base text-earth/90" data-nosnippet>
            <span className="font-semibold text-deep">Wednesday Lunch Club</span>: Wednesdays, 11:00am
            – 2:00pm. Next session: Wednesday 16th December 2026. The club opens back on Wednesday
            3rd February 2027.
          </p>
          {hasAnyEvents ? (
            <p className="mt-4 max-w-3xl rounded-xl border border-gold/20 bg-parchment-muted/50 px-4 py-3 text-sm leading-relaxed text-earth sm:text-base">
              {events.cardsCalendarHint}
            </p>
          ) : null}
        </header>

        {!hasAnyEvents ? (
          <p className="mb-10 max-w-3xl text-lg leading-relaxed text-earth">{events.comingSoonBody}</p>
        ) : null}

        {hasMainGrid ? (
          <ul className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mainGridItems.map((ev) => (
              <EventPosterCard key={`${ev.title}-${ev.dateLabel}`} ev={ev} ended={isEventEndedLondon(ev)} />
            ))}
          </ul>
        ) : hasPrevious ? (
          <p className="mb-8 max-w-3xl text-base leading-relaxed text-earth">
            No upcoming highlighted events in the cards above just now — see{" "}
            <a href="#previous-events" className="font-semibold text-gold-dim underline-offset-2 hover:underline">
              previous events
            </a>{" "}
            below, or the Temple&apos;s calendar.
          </p>
        ) : null}

        {hasAnyEvents ? (
          <details
            id="previous-events"
            className="group mb-12 scroll-mt-28 overflow-hidden rounded-2xl border border-gold/25 bg-parchment-muted/30 shadow-sm open:bg-parchment-muted/45"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 outline-none transition hover:bg-white/40 focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-parchment sm:px-5 sm:py-4 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 text-left">
                <span className="font-display text-lg font-semibold text-deep sm:text-xl">
                  {events.previousEventsTitle}
                </span>
                <span className="ml-2 whitespace-nowrap text-sm font-normal text-earth/80">
                  ({previousItems.length})
                </span>
                <span className="mt-0.5 block text-xs text-earth/70 sm:text-sm">
                  {events.previousEventsToggleHint}
                </span>
              </span>
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/35 bg-white/70 text-gold-dim shadow-sm"
                aria-hidden
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 transition-transform duration-200 group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </summary>
            <div className="border-t border-gold/15 px-2 pb-6 pt-2 sm:px-4 sm:pt-4">
              {previousItems.length > 0 ? (
                <>
                  <p className="mb-4 max-w-3xl px-2 text-sm leading-relaxed text-earth sm:px-0 sm:text-base">
                    {events.previousEventsIntro}
                  </p>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {previousItems.map((ev) => (
                      <EventPosterCard key={`prev-${ev.dateIso ?? "nodate"}-${ev.title}`} ev={ev} ended />
                    ))}
                  </ul>
                </>
              ) : (
                <p className="max-w-3xl px-2 py-3 text-sm leading-relaxed text-earth sm:px-0 sm:text-base">
                  {events.previousEventsEmptyBody}
                </p>
              )}
            </div>
          </details>
        ) : null}

        <div className="border-t border-gold/15 pt-10">
          <h3 className="font-display text-xl font-semibold text-deep sm:text-2xl">The Temple&apos;s calendar</h3>
          <div className="mt-2 max-w-3xl space-y-3 text-base leading-relaxed text-earth sm:text-lg">
            {calendarIntroParts.map((text, idx) => (
              <p
                key={idx}
                className={
                  text.startsWith("⚠️")
                    ? "rounded-xl border border-gold/25 bg-parchment-muted/60 px-4 py-3 text-base leading-relaxed text-earth"
                    : undefined
                }
              >
                {text}
              </p>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={getTempleCalendarOpenUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-full bg-gold px-5 py-3 text-sm font-semibold text-deep shadow-sm transition hover:bg-saffron sm:w-auto sm:py-2.5"
            >
              {templeCalendar.openLabel}
            </a>
            <a
              href={getTempleCalendarSubscribeUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-full border-2 border-gold/50 bg-white/80 px-5 py-3 text-sm font-semibold text-gold-dim transition hover:border-gold hover:bg-white hover:text-deep sm:w-auto sm:py-2.5"
            >
              {templeCalendar.subscribeGoogleLabel}
            </a>
            <a
              href={getTempleCalendarIcalUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-full border-2 border-gold/50 bg-white/80 px-5 py-3 text-sm font-semibold text-gold-dim transition hover:border-gold hover:bg-white hover:text-deep sm:w-auto sm:py-2.5"
            >
              {templeCalendar.icalSubscribeLabel}
            </a>
            <a
              href={getTempleCalendarWebcalUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-full border-2 border-gold/35 bg-parchment-muted/80 px-5 py-3 text-sm font-semibold text-earth transition hover:border-gold hover:text-deep sm:w-auto sm:py-2.5"
            >
              {templeCalendar.webcalAppleLabel}
            </a>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-gold/20 bg-white/60 shadow-sm">
            <ScrollSafeIframe
              title={templeCalendar.embedTitle}
              src={embedSrc}
              unlockLabel="Click or tap to use the calendar"
              className="h-[min(36rem,70vh)] w-full min-h-[20rem] border-0 sm:h-[32rem] lg:h-[36rem]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
