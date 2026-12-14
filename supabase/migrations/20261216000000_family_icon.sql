-- =====================================================================================
-- SQL 30: A family icon (run AFTER 20261215000000_families.sql)
--  * families.icon: the small picture shown beside a family's name (for example "heart").
-- Safe to run more than once.
-- =====================================================================================
alter table public.families add column if not exists icon text;
