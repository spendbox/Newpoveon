-- =====================================================================================
-- SQL 41: medicines, health details and the cycle tracker (run AFTER 20261226000000_pove_guests.sql)
--  * health_profiles: each person's allergies, long-term conditions, the medicines they take,
--    and pregnancy and breastfeeding. They fill it in on "My health details", and Dr Pove adds
--    what they tell him on a call. His medicine safety checks read it.
--  * cycle_periods: the dates of each period, logged in the Cycle tracker.
--  * pove_med_plans: the over-the-counter medicine plans Dr Pove sends after a call, shown on Home.
--  * booking_settings.pove_meds: the admin's changes to Dr Pove's medicine list (medicines
--    switched off, a pharmacist's note per medicine, extra rules).
--  * Only the server reads or writes these.
-- Safe to run more than once.
-- =====================================================================================
create table if not exists public.health_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  allergies text[] not null default '{}',
  no_allergies boolean not null default false,
  conditions text[] not null default '{}',
  other_conditions text not null default '' check (char_length(other_conditions) <= 300),
  no_conditions boolean not null default false,
  medicines text[] not null default '{}',
  no_medicines boolean not null default false,
  pregnant text check (pregnant in ('yes', 'no', 'maybe')),
  pregnant_at timestamptz,
  breastfeeding boolean,
  updated_at timestamptz not null default now()
);
alter table public.health_profiles enable row level security;
revoke all on public.health_profiles from anon, authenticated;

create table if not exists public.cycle_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  start_day date not null,
  end_day date,
  created_at timestamptz not null default now(),
  unique (user_id, start_day)
);
create index if not exists cycle_periods_user_idx on public.cycle_periods (user_id, start_day desc);
alter table public.cycle_periods enable row level security;
revoke all on public.cycle_periods from anon, authenticated;

create table if not exists public.pove_med_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  call_id uuid references public.dr_pove_calls (id) on delete cascade,
  person text,
  plan jsonb not null default '{}'::jsonb,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists pove_med_plans_user_idx on public.pove_med_plans (user_id, created_at desc);
alter table public.pove_med_plans enable row level security;
revoke all on public.pove_med_plans from anon, authenticated;

alter table public.booking_settings add column if not exists pove_meds jsonb not null default '{}'::jsonb;
