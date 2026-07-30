-- One-off “skip this next automatic date” for recurring home cards.
-- When `skip_occurrence_date` matches the computed next occurrence, the site shows the following slot.

alter table public.recurring_event_settings
  add column if not exists skip_occurrence_date date null;
