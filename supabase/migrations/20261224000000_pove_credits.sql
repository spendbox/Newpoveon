-- =====================================================================================
-- SQL 38: call time for Dr Pove, bought like top-up credit (run AFTER 20261223000000_pove_task_body.sql)
--  * pove_credits: how many seconds of call time each person has left.
--  * pove_topups: each top-up payment (Paystack), and how much time it adds.
--  * dr_pove_calls.credit / charged_seconds: calls paid from call time, and how much of the
--    call has been taken off their time so far.
--  * pove_credit_add / pove_charge: add or take off time in one safe step.
--  * The admin's price is now per 15 minutes of call time.
--  * Only the server reads or writes these.
-- Safe to run more than once.
-- =====================================================================================
create table if not exists public.pove_credits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seconds integer not null default 0 check (seconds >= 0),
  updated_at timestamptz not null default now()
);
alter table public.pove_credits enable row level security;
revoke all on public.pove_credits from anon, authenticated;

create table if not exists public.pove_topups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reference text not null unique,
  seconds integer not null check (seconds > 0),
  amount_kobo integer not null check (amount_kobo >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists pove_topups_user_idx on public.pove_topups (user_id, created_at desc);
alter table public.pove_topups enable row level security;
revoke all on public.pove_topups from anon, authenticated;

alter table public.dr_pove_calls add column if not exists credit boolean not null default false;
alter table public.dr_pove_calls add column if not exists charged_seconds integer not null default 0;

-- Add (or, with a negative number, take off) call time. Never goes below zero. Returns the new total.
create or replace function public.pove_credit_add(p_user uuid, p_delta integer)
returns integer language plpgsql security definer set search_path = public as $$
declare v integer;
begin
  insert into public.pove_credits (user_id, seconds) values (p_user, greatest(0, p_delta))
  on conflict (user_id) do update set seconds = greatest(0, public.pove_credits.seconds + p_delta), updated_at = now()
  returning seconds into v;
  return v;
end $$;

-- Take the time a call has used so far off the person's call time (only what wasn't taken already).
create or replace function public.pove_charge(p_call uuid, p_used integer)
returns integer language plpgsql security definer set search_path = public as $$
declare v_user uuid; v_done integer; v_delta integer;
begin
  select user_id, charged_seconds into v_user, v_done from public.dr_pove_calls where id = p_call and credit for update;
  if not found or p_used <= v_done then return 0; end if;
  v_delta := p_used - v_done;
  update public.dr_pove_calls set charged_seconds = p_used where id = p_call;
  perform public.pove_credit_add(v_user, -v_delta);
  return v_delta;
end $$;

revoke all on function public.pove_credit_add(uuid, integer) from public, anon, authenticated;
revoke all on function public.pove_charge(uuid, integer) from public, anon, authenticated;
