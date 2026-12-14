-- =====================================================================================
-- SQL 29: Families (run AFTER 20261214000000_challenge_reviews.sql)
--  * families: a named family (for example "The Okafors"), created by one account.
--  * family_memberships: which accounts belong to a family, when each one watched the video and
--    agreed to the terms (and which version), and whether they share their basic summary.
--  * family_invites: an invitation sent to an email address. Only a fingerprint (sha256) of the
--    private link is stored. The person must sign in with that same email to accept.
--  * family_members.family_id: put someone you look after (a child, a parent) into a family.
--  * Only the server reads or writes these tables. People can't read or change them directly.
-- Safe to run more than once.
-- =====================================================================================

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  created_at timestamptz not null default now()
);
create index if not exists families_owner_idx on public.families (owner_id);

create table if not exists public.family_memberships (
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  status text not null default 'joined' check (status in ('joined','left')),
  label text check (label is null or char_length(label) <= 30),
  share_summary boolean not null default true,
  video_at timestamptz,
  agreed_at timestamptz,
  agreement_version text,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (family_id, user_id)
);
create index if not exists family_memberships_user_idx on public.family_memberships (user_id);

create table if not exists public.family_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  invited_by uuid not null references auth.users (id) on delete cascade,
  email text not null check (char_length(email) between 5 and 120),
  label text check (label is null or char_length(label) <= 30),
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  expires_at timestamptz not null,
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists family_invites_family_idx on public.family_invites (family_id);
create index if not exists family_invites_email_idx on public.family_invites (lower(email));

alter table public.family_members add column if not exists family_id uuid references public.families (id) on delete set null;
create index if not exists family_members_family_idx on public.family_members (family_id);

alter table public.families enable row level security;
alter table public.family_memberships enable row level security;
alter table public.family_invites enable row level security;
revoke all on public.families from anon, authenticated;
revoke all on public.family_memberships from anon, authenticated;
revoke all on public.family_invites from anon, authenticated;
