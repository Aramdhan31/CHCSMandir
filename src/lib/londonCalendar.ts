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

/** English ordinal for a calendar day: 1 → 1st, 2 → 2nd, 3 → 3rd, 4 → 4th, … */
export function dayWithOrdinal(day: number | string): string {
  const n = typeof day === "string" ? Number(day) : day;
  if (!Number.isFinite(n) || n < 1) return String(day);
  const v = Math.trunc(n);
  const mod100 = v % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${v}th`;
  switch (v % 10) {
    case 1:
      return `${v}st`;
    case 2:
      return `${v}nd`;
    case 3:
      return `${v}rd`;
    default:
      return `${v}th`;
  }
}

/** e.g. "Thursday 30th July 2026" — stable on server and browser (no ICU comma differences). */
export function formatLondonDateLong(now = new Date()): string {
  const p = londonDateLongFormatter.formatToParts(now);
  return `${part(p, "weekday")} ${dayWithOrdinal(part(p, "day"))} ${part(p, "month")} ${part(p, "year")}`;
}
