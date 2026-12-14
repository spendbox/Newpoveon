-- =====================================================================================
-- SQL 28: Health challenge card reviews (run AFTER 20261212000000_tool_data.sql)
--  * The health challenge cards live in the app's code. This table only holds what is
--    decided in Admin -> Health challenges: whether a doctor has approved a card, who
--    reviewed it, private notes, edited wording, and whether a card is hidden.
--  * edits holds only the fields that were changed. An empty edits means "use the default text".
--  * A card shows "Reviewed by a doctor" only when its status is 'approved'.
--  * Only the server can read or write it (no one else gets access).
-- Safe to run more than once.
-- =====================================================================================

create table if not exists public.challenge_reviews (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,60}$'),
  status text not null default 'draft' check (status in ('draft', 'approved', 'changes')),
  reviewer text check (char_length(reviewer) <= 80),
  notes text check (char_length(notes) <= 2000),
  edits jsonb not null default '{}'::jsonb,
  hidden boolean not null default false,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.challenge_reviews enable row level security;
revoke all on public.challenge_reviews from anon, authenticated;
