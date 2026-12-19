-- SQL 44: Pharmacy partners. Each pharmacy gets its own QR code; we count scans, and the payments
-- and Pove calls that follow, so you can see which pharmacies bring people in.
-- Safe to run more than once.

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9]{4,12}$'),
  name text not null,
  area text,
  contact_name text,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One row per scan. `visitor` is a random id kept on the phone, so repeat scans from one person can be told apart.
create table if not exists public.partner_scans (
  id bigint generated always as identity primary key,
  partner_id uuid not null references public.partners(id) on delete cascade,
  visitor text,
  created_at timestamptz not null default now()
);
create index if not exists partner_scans_partner_idx on public.partner_scans (partner_id, created_at desc);

-- Which pharmacy brought each payment and each call (empty when they didn't come from a QR code).
alter table public.pove_topups add column if not exists partner_id uuid references public.partners(id) on delete set null;
alter table public.dr_pove_calls add column if not exists partner_id uuid references public.partners(id) on delete set null;
create index if not exists pove_topups_partner_idx on public.pove_topups (partner_id) where partner_id is not null;
create index if not exists dr_pove_calls_partner_idx on public.dr_pove_calls (partner_id) where partner_id is not null;

-- Only the server (service role) reads and writes these.
alter table public.partners enable row level security;
alter table public.partner_scans enable row level security;
revoke all on public.partners from anon, authenticated;
revoke all on public.partner_scans from anon, authenticated;
