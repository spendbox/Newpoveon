-- SQL 49: "Unlock all five" bundle for brain games.
-- One payment unlocks the full results of every brain game, for good.
-- It starts switched off at ₦2,000; turn it on and set the price in Admin → Brain games.
-- Safe to run more than once.

-- Allow a settings row called 'all' for the bundle (a paid unlock for 'all' covers every game).
alter table public.brain_games drop constraint if exists brain_games_slug_check;
alter table public.brain_games add constraint brain_games_slug_check
  check (slug in ('memory', 'reaction', 'focus', 'iq', 'brain-age', 'all'));

insert into public.brain_games (slug, active, price_naira) values ('all', false, 2000)
  on conflict (slug) do nothing;
