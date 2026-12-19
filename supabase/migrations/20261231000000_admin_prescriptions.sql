-- SQL 45: Prescriptions written from the admin, for any patient (in the app or not).
-- Each one names the licensed doctor who decided on it, and can be downloaded as a PDF.
-- Safe to run more than once. Run after SQL 43 (it uses the review doctors list).

create table if not exists public.admin_prescriptions (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  patient_name text not null check (char_length(patient_name) between 2 and 120),
  patient_age text,
  patient_sex text,
  patient_weight text,
  patient_phone text,
  patient_email text,
  patient_address text,
  diagnosis text not null default '' check (char_length(diagnosis) <= 1000),
  medicines text not null check (char_length(medicines) between 2 and 3000),
  rx jsonb not null default '[]'::jsonb,
  advice text not null default '' check (char_length(advice) <= 2000),
  follow_up text not null default '' check (char_length(follow_up) <= 300),
  -- The prescribing doctor, kept as written on the day (even if their details change later).
  doctor_id uuid references public.review_doctors(id) on delete set null,
  doctor_name text not null,
  doctor_mdcn text,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists admin_prescriptions_created_idx on public.admin_prescriptions (created_at desc);

-- Only the server (service role) reads and writes these.
alter table public.admin_prescriptions enable row level security;
revoke all on public.admin_prescriptions from anon, authenticated;
