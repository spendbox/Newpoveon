-- =====================================================================================
-- SQL 35: Dr Pove's memory and the weekly checklist (run AFTER 20261220000000_dr_pove.sql)
--  * pove_memory: Dr Pove's own notes about each patient, written after reading their health
--    check, check-ins, family and past calls, and updated after every call.
--  * pove_tasks: things on the patient's Home checklist that came from Dr Pove (his plan, tests he
--    suggested, things they asked him to do) and tests they've ticked off.
--  * booking_settings.pove_knowledge: extra notes about Poveon that the admin wants Dr Pove to know.
--  * Only the server reads or writes these.
-- Safe to run more than once.
-- =====================================================================================
create table if not exists public.pove_memory (
  user_id uuid primary key references auth.users (id) on delete cascade,
  memory jsonb not null default '{}'::jsonb,
  sources text,
  built_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.pove_memory enable row level security;
revoke all on public.pove_memory from anon, authenticated;

create table if not exists public.pove_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  call_id uuid references public.dr_pove_calls (id) on delete set null,
  source text not null default 'call' check (source in ('call', 'request', 'test')),
  ref text,
  title text not null check (char_length(title) between 1 and 200),
  detail text,
  href text,
  person text,
  repeat text not null default 'once' check (repeat in ('once', 'daily', 'week')),
  start_day date not null,
  end_day date not null,
  done_at timestamptz,
  done_days date[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists pove_tasks_user_idx on public.pove_tasks (user_id, end_day desc);
create index if not exists pove_tasks_call_idx on public.pove_tasks (call_id);
alter table public.pove_tasks enable row level security;
revoke all on public.pove_tasks from anon, authenticated;

alter table public.booking_settings add column if not exists pove_knowledge text not null default '';
