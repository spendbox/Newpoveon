-- =====================================================================================
-- SQL 34: Dr Pove, the AI clinician you talk to (run AFTER 20261219000000_doctor_cards.sql)
--  * dr_pove_calls: one row per call. It records payment, the conversation as text, and the
--    summary the patient is given at the end. The admin can read these to check quality.
--  * booking_settings: what a call costs and how many minutes it lasts (editable in Admin → Dr Pove).
--  * Only the server reads or writes these.
-- Safe to run more than once.
-- =====================================================================================
alter table public.booking_settings add column if not exists pove_call_price integer not null default 2000 check (pove_call_price >= 0);
alter table public.booking_settings add column if not exists pove_call_minutes integer not null default 15 check (pove_call_minutes between 5 and 60);

create table if not exists public.dr_pove_calls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reference text unique,
  amount_kobo integer not null default 0 check (amount_kobo >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'active', 'ended', 'failed')),
  minutes integer not null default 15,
  transcript jsonb not null default '[]'::jsonb,
  summary jsonb,
  urgent boolean not null default false,
  see_doctor text check (see_doctor is null or see_doctor in ('emergency', 'soon', 'routine', 'not_needed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz
);
create index if not exists dr_pove_calls_user_idx on public.dr_pove_calls (user_id, created_at desc);

alter table public.dr_pove_calls enable row level security;
revoke all on public.dr_pove_calls from anon, authenticated;
