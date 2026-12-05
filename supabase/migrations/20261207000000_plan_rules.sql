-- =====================================================================================
-- SQL 23: "Your plan, your rules" (run AFTER 20261206000000_fix_plan_length.sql)
--  * Adds one column to each person's profile for what they're keeping (things we won't
--    ask them to give up) and their reason for looking after their health.
--  * Only the server reads or writes it. People can't change it directly.
-- Safe to run more than once.
-- =====================================================================================

alter table public.profiles add column if not exists prefs jsonb;
