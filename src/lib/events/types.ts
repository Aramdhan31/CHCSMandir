export type AdminEventItem = {
  id: string;
  /** ISO date `YYYY-MM-DD` */
  date: string;
  /** Optional local time (24h) `HH:MM` (or `HH:MM:SS` from DB). */
  time?: string;
  title: string;
  /** Optional short summary (1–3 sentences) */
  summary?: string;
  /** Optional image path or URL (e.g. `/events/diwali.jpg`) */
  imageSrc?: string;
};

/** Matches `public.recurring_event_settings.kind` and `RecurringEventKind` in `site.ts`. */
export type RecurringEventKind = "monthly_satsang" | "bhajan_satsang";

export type PublishedRecurringSetting = {
  use_automatic_next: boolean;
  override_event_date: string | null;
  override_event_time: string | null;
  hidden_from_site: boolean;
  /**
   * When this matches the **automatic** next `dateIso`, the site shows the following occurrence instead.
   * Stops applying automatically once the schedule moves on (no longer equal).
   */
  skip_occurrence_date: string | null;
};

export type AdminRecurringSetting = {
  kind: RecurringEventKind;
  use_automatic_next: boolean;
  /** ISO date when manual; empty when automatic */
  override_event_date: string;
  /** `HH:MM` for form; empty = use default (11:00 / 15:00) */
  override_event_time: string;
  hidden_from_site: boolean;
  /** Set from admin: skip this automatic next date (must match current automatic next to apply). */
  skip_occurrence_date: string | null;
  /** Hint from server: automatic next ISO date (ignores skip / manual). */
  computed_next_iso: string | null;
};

