/** Calendar values in Europe/London (membership / temple context). */

export function londonCalendarYear(now = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric",
    }).format(now),
  );
}

/** Compact London calendar key `YYYYMMDD` for date comparisons. */
export function londonDateKey(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");
  return get("year") * 10000 + get("month") * 100 + get("day");
}

const londonDateLongFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((p) => p.type === type)?.value ?? "";
}

/** e.g. "Thursday 30 July 2026" — stable on server and browser (no ICU comma differences). */
export function formatLondonDateLong(now = new Date()): string {
  const p = londonDateLongFormatter.formatToParts(now);
  return `${part(p, "weekday")} ${part(p, "day")} ${part(p, "month")} ${part(p, "year")}`;
}
