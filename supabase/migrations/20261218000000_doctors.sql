-- =====================================================================================
-- SQL 32: Doctors (run AFTER 20261217000000_profile_art.sql)
--  * doctors: doctors an admin has added by hand. They log in at /doctors.
--  * doctor_patients: a doctor's patients. The doctor invites by email; the patient joins from the
--    link, agrees, and chooses whether to share their health check (share_health). Data belongs to
--    the patient: they can stop sharing or leave at any time.
--  * doctor_messages: the conversation. Patients type complaints and questions; doctors write notes
--    (with a working assessment) and nudges.
--  * Only the server reads or writes these tables.
-- Safe to run more than once.
-- =====================================================================================
create table if not exists public.doctors (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  licence_no text,
  consult_fee integer check (consult_fee is null or consult_fee >= 0),
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);

create table if not exists public.doctor_patients (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (user_id) on delete cascade,
  patient_id uuid references auth.users (id) on delete set null,
  email text not null,
  label text,
  token_hash text unique,
  status text not null default 'invited' check (status in ('invited', 'active', 'ended')),
  share_health boolean not null default false,
  health_viewed_at timestamptz,
  agreement_version text,
  invited_at timestamptz not null default now(),
  expires_at timestamptz,
  accepted_at timestamptz,
  ended_at timestamptz
);
create unique index if not exists doctor_patients_unique on public.doctor_patients (doctor_id, lower(email)) where status <> 'ended';
create index if not exists doctor_patients_patient_idx on public.doctor_patients (patient_id) where status = 'active';

create table if not exists public.doctor_messages (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.doctor_patients (id) on delete cascade,
  from_doctor boolean not null,
  kind text not null check (kind in ('complaint', 'question', 'appointment', 'note', 'nudge', 'request')),
  assessment text,
  body text not null check (char_length(body) between 1 and 4000),
  urgent boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists doctor_messages_link_idx on public.doctor_messages (link_id, created_at desc);

alter table public.doctors enable row level security;
alter table public.doctor_patients enable row level security;
alter table public.doctor_messages enable row level security;
revoke all on public.doctors, public.doctor_patients, public.doctor_messages from anon, authenticated;
