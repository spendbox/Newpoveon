-- SQL 48: Brain games (Memory Test first; Reaction, Focus, IQ and Brain Age later).
-- Free to play; the full result can be unlocked for the price set in Admin → Brain games.
-- Safe to run more than once.

-- Each game's settings, edited in the admin.
create table if not exists public.brain_games (
  slug text primary key check (slug in ('memory', 'reaction', 'focus', 'iq', 'brain-age')),
  active boolean not null default true,
  price_naira integer not null default 0 check (price_naira between 0 and 1000000),
  updated_at timestamptz not null default now()
);
insert into public.brain_games (slug) values ('memory'), ('reaction'), ('focus'), ('iq'), ('brain-age')
  on conflict (slug) do nothing;

-- Every finished play. user_id is the account, or a guest session for people not logged in
-- (moved to their account when they sign up).
create table if not exists public.brain_plays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  game text not null references public.brain_games (slug),
  score integer not null check (score between 0 and 1000),
  percentile integer check (percentile between 1 and 99),
  details jsonb not null default '{}'::jsonb,
  seed text not null,
  seconds integer,
  created_at timestamptz not null default now(),
  unique (game, seed)
);
create index if not exists brain_plays_user_idx on public.brain_plays (user_id, game, created_at desc);
create index if not exists brain_plays_game_idx on public.brain_plays (game, created_at desc);

-- Paying to see full results for a game (all plays, past and future).
create table if not exists public.brain_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  game text not null references public.brain_games (slug),
  reference text not null unique,
  amount_kobo integer not null check (amount_kobo >= 0),
  email text,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists brain_unlocks_user_idx on public.brain_unlocks (user_id, game) where status = 'paid';

-- Only the server (service role) reads and writes these.
alter table public.brain_games enable row level security;
alter table public.brain_plays enable row level security;
alter table public.brain_unlocks enable row level security;
revoke all on public.brain_games, public.brain_plays, public.brain_unlocks from anon, authenticated;
