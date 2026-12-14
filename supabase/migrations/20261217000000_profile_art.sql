-- =====================================================================================
-- SQL 31: A profile picture (run AFTER 20261216000000_family_icon.sql)
--  * profiles.avatar: which illustration the person chose for themselves (for example "p3").
-- Safe to run more than once.
-- =====================================================================================
alter table public.profiles add column if not exists avatar text;
