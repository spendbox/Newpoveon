-- SQL 47: remember when a prescription was emailed to the patient, and to which address.
-- Run after SQL 45. Safe to run more than once.
alter table public.admin_prescriptions add column if not exists emailed_at timestamptz;
alter table public.admin_prescriptions add column if not exists emailed_to text;
alter table public.admin_prescriptions drop constraint if exists admin_prescriptions_emailed_to_check;
alter table public.admin_prescriptions add constraint admin_prescriptions_emailed_to_check
  check (emailed_to is null or char_length(emailed_to) <= 120);
