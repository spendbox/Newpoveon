-- =====================================================================================
-- SQL 40: talk to Dr Pove without an account (run AFTER 20261225000000_pove_minutes.sql)
--  * Guests: someone who pays for Dr Pove from the home page gets a private guest session
--    (Supabase "anonymous" sign-in). Guests have no email, so they don't get a profile row
--    until they create their account; then everything they did moves to that account.
--  * pove_intake: what Dr Pove learned about who the patient is during a call (name, sex, age),
--    so their account knows them when they sign up, and Dr Pove doesn't ask again.
--  * Only the server reads or writes these.
-- Safe to run more than once.
-- =====================================================================================

-- A profile is made when someone signs up with an email. Guests (no email) are skipped.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is null or new.email = '' then return new; end if;
  insert into public.profiles (id, email) values (new.id, lower(new.email)) on conflict (id) do nothing;
  return new;
end $$;

create table if not exists public.pove_intake (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) between 1 and 120),
  sex text check (sex is null or sex in ('male', 'female')),
  age integer check (age is null or age between 0 and 120),
  -- When the age was given, so it can grow with time.
  age_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.pove_intake enable row level security;
revoke all on public.pove_intake from anon, authenticated;

-- The email given for the Paystack receipt, so the admin can see who paid before they have an account.
alter table public.pove_topups add column if not exists email text;
