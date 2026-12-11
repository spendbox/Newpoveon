-- =====================================================================================
-- SQL 26: Family Watch tool (run AFTER 20261209000000_family_payments.sql)
--  * family_watches: one person being looked after (e.g. "Mum"), created by an account holder.
--    reading_token: fingerprint of a private link that lets someone add readings without an
--    account (e.g. Mum's phone, or a carer). invite_token: fingerprint of a link that lets a
--    sibling join as a watcher. Only fingerprints (sha256) are stored, never the links.
--  * family_watch_members: who can see the readings and gets alert emails.
--  * family_watch_readings: blood pressure and blood sugar readings, with their status.
--  * Only the server reads or writes these tables.
-- Safe to run more than once.
-- =====================================================================================

create table if not exists public.family_watches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  relation text not null check (relation in ('mother','father','grandparent','spouse','sibling','child','other')),
  tracks text[] not null default array['bp']::text[],
  reading_token text unique,
  invite_token text unique,
  invite_expires timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists family_watches_owner_idx on public.family_watches (owner_id);

create table if not exists public.family_watch_members (
  watch_id uuid not null references public.family_watches (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'watcher' check (role in ('owner','watcher')),
  name text not null default 'Family' check (char_length(name) between 1 and 40),
  alerts boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (watch_id, user_id)
);
create index if not exists family_watch_members_user_idx on public.family_watch_members (user_id);

create table if not exists public.family_watch_readings (
  id uuid primary key default gen_random_uuid(),
  watch_id uuid not null references public.family_watches (id) on delete cascade,
  kind text not null check (kind in ('bp','sugar')),
  sys int check (sys between 50 and 300),
  dia int check (dia between 30 and 200),
  pulse int check (pulse between 20 and 250),
  sugar int check (sugar between 20 and 700),
  sugar_when text check (sugar_when in ('fasting','random')),
  status text not null check (status in ('good','check','act','urgent')),
  added_by text not null check (char_length(added_by) between 1 and 60),
  created_at timestamptz not null default now()
);
create index if not exists family_watch_readings_idx on public.family_watch_readings (watch_id, created_at desc);

alter table public.family_watches enable row level security;
alter table public.family_watch_members enable row level security;
alter table public.family_watch_readings enable row level security;
revoke all on public.family_watches from anon, authenticated;
revoke all on public.family_watch_members from anon, authenticated;
revoke all on public.family_watch_readings from anon, authenticated;
