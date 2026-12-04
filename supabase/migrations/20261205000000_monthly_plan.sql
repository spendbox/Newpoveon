-- =====================================================================================
-- SQL 21: Monthly plans (run AFTER 20261204000000_daily_cards.sql)
--  * Each paid check now gives a 1-month plan instead of 3 months.
--  * You can still change it any time in Admin -> Check price and plan -> "Plan length (months)".
--  * Plans people have already paid for keep their current end date.
-- Safe to run more than once.
-- =====================================================================================

alter table public.booking_settings alter column plan_months set default 1;
update public.booking_settings set plan_months = 1, updated_at = now() where id = 1;
