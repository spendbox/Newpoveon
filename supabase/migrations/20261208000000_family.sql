-- =====================================================================================
-- SQL 24: "My family" (run AFTER 20261207000000_plan_rules.sql)
--  * family_members: the people someone looks after (parents, children, a partner...).
--    Each has a name, how they're related, date of birth, sex, and (optional) genotype,
--    plus a record of the consent the account holder gave when adding them.
--  * family_entries: each check done for a family member (adult check, elder checks,
--    growth, vaccines, milestones, PSC-17, healthy habits), with the answers and results.
--  * invite_token lets a grown-up family member answer their own check from a link.
--  * Only the server reads or writes these tables. People can't read or change them directly.
-- Safe to run more than once.
-- =====================================================================================

create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  relation text not null check (relation in ('mother','father','child','spouse','grandparent','sibling','other')),
  dob date not null,
  sex text not null check (sex in ('male','female')),
  genotype text check (genotype in ('AA','AS','AC','SS','SC','unknown')),
  consent text not null,
  consent_at timestamptz not null default now(),
  invite_token text unique,
  invite_expires timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists family_members_owner_idx on public.family_members (owner_id);

create table if not exists public.family_entries (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.family_members (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('adult','elder','growth','vaccines','milestones','psc','habits')),
  mode text not null default 'proxy' check (mode in ('together','link','proxy')),
  data jsonb not null default '{}'::jsonb,
  result jsonb,
  created_at timestamptz not null default now()
);
create index if not exists family_entries_member_idx on public.family_entries (member_id, kind, created_at desc);
create index if not exists family_entries_owner_idx on public.family_entries (owner_id);

alter table public.family_members enable row level security;
alter table public.family_entries enable row level security;
revoke all on public.family_members from anon, authenticated;
revoke all on public.family_entries from anon, authenticated;
