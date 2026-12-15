-- =====================================================================================
-- SQL 36: count voice problems on Dr Pove calls (run AFTER 20261221000000_pove_memory.sql)
--  * dr_pove_calls.voice_issues: how many times the phone reported it couldn't play Dr Pove's voice
--    during that call (blocked by the phone, or failed after every retry). Shown in Admin → Dr Pove.
-- Safe to run more than once.
-- =====================================================================================
alter table public.dr_pove_calls add column if not exists voice_issues integer not null default 0;
