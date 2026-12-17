-- =====================================================================================
-- SQL 43: doctors review Dr. Pove's calls (run AFTER 20261228000000_member_health.sql)
--  * review_doctors: the doctors the admin adds (name, email, MDCN number). No login: each one
--    gets an email with a private link for every call they're given.
--  * call_reviews: one per finished call. Which doctor has it, the private link (stored only as a
--    fingerprint), when it was sent, opened and reviewed, the doctor's note and prescription.
--    A case not opened in time moves to the next doctor.
--  * Only the server reads or writes these.
-- Safe to run more than once.
-- =====================================================================================
create table if not exists public.review_doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null unique check (char_length(email) between 5 and 120),
  mdcn text not null default '' check (char_length(mdcn) <= 40),
  active boolean not null default true,
  last_assigned_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.review_doctors enable row level security;
revoke all on public.review_doctors from anon, authenticated;

create table if not exists public.call_reviews (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null unique references public.dr_pove_calls (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  doctor_id uuid references public.review_doctors (id) on delete set null,
  tried uuid[] not null default '{}',
  token_hash text unique,
  status text not null default 'waiting' check (status in ('waiting', 'sent', 'opened', 'reviewed')),
  urgent boolean not null default false,
  assigned_at timestamptz,
  opened_at timestamptz,
  reviewed_at timestamptz,
  expires_at timestamptz,
  agree boolean,
  notes text not null default '' check (char_length(notes) <= 4000),
  prescription text not null default '' check (char_length(prescription) <= 3000),
  rx jsonb not null default '[]'::jsonb,
  edits int not null default 0,
  patient_told_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists call_reviews_status_idx on public.call_reviews (status, assigned_at);
create index if not exists call_reviews_doctor_idx on public.call_reviews (doctor_id, reviewed_at desc);
create index if not exists call_reviews_user_idx on public.call_reviews (user_id, created_at desc);
alter table public.call_reviews enable row level security;
revoke all on public.call_reviews from anon, authenticated;
