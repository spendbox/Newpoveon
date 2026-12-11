-- =====================================================================================
-- SQL 27: Tools remember people (run AFTER 20261211000000_family_watch.sql)
--  * tool_data: what each tool saved, per account and per person the tool was used for.
--    person_id is 'me' (the account holder) or the id of one of their family members.
--    tool is the tool's short name (e.g. 'heart-rewind'), or '_facts' for the person's
--    numbers that every tool can reuse (age, sex, blood pressure, weight, genotype...).
--  * Only the server reads or writes this table.
-- Safe to run more than once.
-- =====================================================================================

create table if not exists public.tool_data (
  owner_id uuid not null references auth.users (id) on delete cascade,
  person_id text not null check (person_id = 'me' or person_id ~ '^[0-9a-f-]{36}$'),
  tool text not null check (tool ~ '^[a-z_][a-z0-9-]{1,39}$'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, person_id, tool)
);

alter table public.tool_data enable row level security;
revoke all on public.tool_data from anon, authenticated;
