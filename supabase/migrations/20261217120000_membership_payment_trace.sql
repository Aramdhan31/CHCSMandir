-- Trace website payments back to SumUp, without merging them into membership_members.
-- Do not run this against the live database until it has been approved.
-- Existing link_only rows are left as they are.

alter table public.membership_payment_intents
  add column if not exists sumup_transaction_id text,
  add column if not exists sumup_transaction_code text,
  add column if not exists paid_at timestamptz,
  add column if not exists receipt_token text,
  add column if not exists confirm_by_email boolean not null default false,
  add column if not exists email_delivery_status text not null default 'not_requested',
  add column if not exists email_sent_at timestamptz,
  add column if not exists email_attempted_at timestamptz,
  add column if not exists email_attempt_id text,
  add column if not exists email_dispatch_started_at timestamptz,
  add column if not exists email_accepted_at timestamptz,
  add column if not exists linked_member_id uuid references public.membership_members (id) on delete set null,
  add column if not exists manual_reconciliation text,
  add column if not exists manual_reconciliation_note text,
  add column if not exists manual_reconciled_at timestamptz;

alter table public.membership_payment_intents
  drop constraint if exists membership_payment_intents_payment_status_check;

alter table public.membership_payment_intents
  add constraint membership_payment_intents_payment_status_check
  check (payment_status in ('pending', 'paid', 'failed', 'expired', 'link_only', 'review'));

alter table public.membership_payment_intents
  drop constraint if exists membership_payment_intents_email_delivery_check;

alter table public.membership_payment_intents
  add constraint membership_payment_intents_email_delivery_check
  check (email_delivery_status in ('not_requested', 'pending', 'sending', 'sent', 'failed', 'uncertain'));

alter table public.membership_payment_intents
  drop constraint if exists membership_payment_intents_manual_reconciliation_check;

alter table public.membership_payment_intents
  add constraint membership_payment_intents_manual_reconciliation_check
  check (
    manual_reconciliation is null
    or manual_reconciliation in ('paid_outside_checkout', 'not_paid', 'duplicate')
  );

create unique index if not exists membership_payment_intents_receipt_token_idx
  on public.membership_payment_intents (receipt_token)
  where receipt_token is not null;

create unique index if not exists membership_payment_intents_sumup_checkout_id_uidx
  on public.membership_payment_intents (sumup_checkout_id)
  where sumup_checkout_id is not null;

create table if not exists public.membership_payment_audit (
  id uuid primary key default gen_random_uuid(),
  intent_id uuid not null references public.membership_payment_intents (id) on delete cascade,
  action text not null,
  detail text,
  actor text not null default 'system',
  created_at timestamptz not null default now()
);

create index if not exists membership_payment_audit_intent_idx
  on public.membership_payment_audit (intent_id, created_at desc);

alter table public.membership_payment_audit enable row level security;
revoke all on public.membership_payment_audit from anon, authenticated;
grant select, insert, update, delete on table public.membership_payment_audit to service_role;
