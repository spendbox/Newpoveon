-- =====================================================================================
-- SQL 42: health details for family members (run AFTER 20261227000000_pove_medicines.sql)
--  * member_health_profiles: allergies, long-term conditions, medicines and (for women aged
--    10 to 55) pregnancy and breastfeeding, for each person in My family. Filled in on their
--    page, and added to by Dr Pove when a call is about them. His medicine checks read it.
--  * Goes when the family member is removed. Only the server reads or writes it.
-- Safe to run more than once.
-- =====================================================================================
create table if not exists public.member_health_profiles (
  member_id uuid primary key references public.family_members (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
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
create index if not exists member_health_owner_idx on public.member_health_profiles (owner_id);
alter table public.member_health_profiles enable row level security;
revoke all on public.member_health_profiles from anon, authenticated;
