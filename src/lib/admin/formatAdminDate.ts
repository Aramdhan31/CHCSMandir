/** Clear UK-style dates for committee admin (readable on phones for older users). */

export function formatAdminDate(isoDateOrDateTime: string): string {
  const raw = isoDateOrDateTime.trim();
  if (!raw) return "—";

  // Calendar date only (YYYY-MM-DD) — parse as noon to avoid timezone slip.
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const t = Date.parse(`${raw}T12:00:00`);
    if (Number.isNaN(t)) return raw;
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(t));
  }

  const t = Date.parse(raw);
  if (Number.isNaN(t)) return raw;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(t));
}

export function formatAdminTime(isoDateTime: string): string {
  const t = Date.parse(isoDateTime);
  if (Number.isNaN(t)) return "";
  return new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(t));
}

/** Two-line friendly stamp for lists (date + time). */
export function formatAdminDateTimeParts(isoDateTime: string): {
  date: string;
  time: string;
} {
  return {
    date: formatAdminDate(isoDateTime),
    time: formatAdminTime(isoDateTime),
  };
}
