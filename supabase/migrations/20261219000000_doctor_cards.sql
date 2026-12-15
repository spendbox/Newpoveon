-- =====================================================================================
-- SQL 33: Doctor business cards and consultation fees (run AFTER 20261218000000_doctors.sql)
--  * doctors: a public card (slug, specialty, clinic, bio), an "accepting new patients" switch,
--    and the small share Poveon keeps from each paid consultation (fee_percent).
--  * doctor_payments: each consultation a patient pays for. The doctor is paid out by the admin.
--  * Only the server reads or writes these tables.
-- Safe to run more than once.
-- =====================================================================================
alter table public.doctors add column if not exists slug text;
alter table public.doctors add column if not exists specialty text;
alter table public.doctors add column if not exists clinic text;
alter table public.doctors add column if not exists bio text;
alter table public.doctors add column if not exists accepting boolean not null default true;
alter table public.doctors add column if not exists fee_percent integer not null default 10 check (fee_percent between 0 and 50);
create unique index if not exists doctors_slug_unique on public.doctors (lower(slug)) where slug is not null;

create table if not exists public.doctor_payments (
  id uuid primary key default gen_random_uuid(),
  link_id uuid references public.doctor_patients (id) on delete set null,
  doctor_id uuid not null references public.doctors (user_id) on delete cascade,
  patient_id uuid references auth.users (id) on delete set null,
  reference text not null unique,
  amount_kobo integer not null check (amount_kobo > 0),
  fee_kobo integer not null default 0 check (fee_kobo >= 0),
  reason text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  paid_out_at timestamptz
);
create index if not exists doctor_payments_doctor_idx on public.doctor_payments (doctor_id, created_at desc);

alter table public.doctor_payments enable row level security;
revoke all on public.doctor_payments from anon, authenticated;
