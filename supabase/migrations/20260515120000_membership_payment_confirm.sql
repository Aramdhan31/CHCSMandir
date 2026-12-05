-- Allow optional email on payment intents, and track SumUp checkout + confirmation mail.

alter table public.membership_payment_intents
  alter column email drop not null;

alter table public.membership_payment_intents
  add column if not exists sumup_checkout_id text,
  add column if not exists payment_status text not null default 'pending',
  add column if not exists confirmation_sent_at timestamptz null;

alter table public.membership_payment_intents
  drop constraint if exists membership_payment_intents_payment_status_check;

alter table public.membership_payment_intents
  add constraint membership_payment_intents_payment_status_check
  check (payment_status in ('pending', 'paid', 'failed', 'expired', 'link_only'));

create index if not exists membership_payment_intents_sumup_checkout_id_idx
  on public.membership_payment_intents (sumup_checkout_id)
  where sumup_checkout_id is not null;
