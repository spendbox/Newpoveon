-- =====================================================================================
-- SQL 20: Daily card edits (run AFTER 20261202000000_funnel.sql)
--  * The 400 daily cards live in the app's code. This table only holds changes made in
--    Admin -> Daily cards: new wording for a card, or hiding it.
--  * An empty field means "use the default text".
--  * Only the server can read or write it (no one else gets access).
-- Safe to run more than once.
-- =====================================================================================

create table if not exists public.daily_card_overrides (
  id text primary key check (char_length(id) between 1 and 40),
  title text check (char_length(title) between 1 and 80),
  body text check (char_length(body) between 1 and 400),
  why text check (char_length(why) between 1 and 400),
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.daily_card_overrides enable row level security;
revoke all on public.daily_card_overrides from anon, authenticated;
