-- Optional community nickname on online payment intents (alongside full name).

alter table public.membership_payment_intents
  add column if not exists nickname text;
