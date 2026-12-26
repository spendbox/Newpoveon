-- SQL 52: The Poveon Network, stage 1 (partner organisations).
-- Pharmacies, labs, hospitals, clinics and doctors join Poveon and offer Pove at their own price.
-- Poveon keeps a fixed base fee per minute (changed in Admin -> Network). Payments are split by
-- Paystack when the customer pays: the base fee to Poveon, the rest to the organisation's own
-- Paystack sub-account. Builds on the pharmacy partners from SQL 44. Safe to run more than once.

-- 1. Organisations: the pharmacy partners table gets the details of any kind of organisation.
alter table public.partners add column if not exists kind text not null default 'pharmacy';
alter table public.partners drop constraint if exists partners_kind_check;
alter table public.partners add constraint partners_kind_check check (kind in ('pharmacy', 'lab', 'hospital', 'clinic', 'doctor', 'other'));
alter table public.partners add column if not exists email text;
alter table public.partners add column if not exists country text not null default 'NG';
alter table public.partners add column if not exists licence_no text;
alter table public.partners add column if not exists about text;
-- Their price per minute in naira. Empty: Poveon's own price.
alter table public.partners add column if not exists minute_price integer check (minute_price is null or minute_price between 0 and 100000);
-- Where their share is paid: a Paystack sub-account (bank details are kept by Paystack, not here).
alter table public.partners add column if not exists paystack_subaccount text;
alter table public.partners add column if not exists bank_name text;
alter table public.partners add column if not exists account_last4 text;
alter table public.partners add column if not exists account_name text;

-- 2. Poveon's base fee per minute (₦350 to start), the least an organisation must add on top of it
--    (₦50 to start, so the lowest price an organisation can sell at is ₦400 a minute), and the
--    highest price an organisation may charge per minute. All three can be changed in Admin -> Poveon Network.
alter table public.booking_settings add column if not exists pove_base_fee integer not null default 350 check (pove_base_fee between 0 and 100000);
alter table public.booking_settings add column if not exists pove_org_min_margin integer not null default 50 check (pove_org_min_margin between 0 and 100000);
alter table public.booking_settings add column if not exists pove_org_max_price integer not null default 1500 check (pove_org_max_price between 0 and 100000);

-- 3. Each payment keeps how it was split.
alter table public.pove_topups add column if not exists price_per_minute integer;
alter table public.pove_topups add column if not exists base_fee_kobo bigint;
alter table public.pove_topups add column if not exists org_share_kobo bigint;
-- true: Paystack paid the organisation's share straight to its sub-account. false: Poveon owes it.
alter table public.pove_topups add column if not exists org_paid_direct boolean;

-- 4. A customer stays with the organisation that first brought them.
create table if not exists public.org_customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  partner_id uuid not null references public.partners(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists org_customers_partner_idx on public.org_customers (partner_id);
alter table public.org_customers enable row level security;
revoke all on public.org_customers from anon, authenticated;
