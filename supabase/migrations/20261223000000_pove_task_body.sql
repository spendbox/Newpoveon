-- =====================================================================================
-- SQL 37: details for Dr Pove's everyday cards (run AFTER 20261222000000_pove_voice_issues.sql)
--  * pove_tasks.body: what exactly to do (for example the actual warning signs to watch for),
--    shown when the patient taps the card.
-- Safe to run more than once.
-- =====================================================================================
alter table public.pove_tasks add column if not exists body text;
