-- SQL 39: Dr Pove calls are paid per minute, and new patients get free minutes once.
-- Safe to run more than once.

-- Price per minute in naira (default ₦150), and free minutes for new patients (default 5, 0 = none).
alter table public.booking_settings add column if not exists pove_minute_price integer not null default 150;
alter table public.booking_settings add column if not exists pove_free_minutes integer not null default 5;
do $$ begin
  alter table public.booking_settings add constraint booking_settings_pove_minute_price_check check (pove_minute_price >= 0);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.booking_settings add constraint booking_settings_pove_free_minutes_check check (pove_free_minutes between 0 and 60);
exception when duplicate_object then null; end $$;

-- When someone got their free starter minutes (so they only get them once).
alter table public.pove_credits add column if not exists trial_at timestamptz;
