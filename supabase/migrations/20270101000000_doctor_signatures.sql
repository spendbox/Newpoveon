-- SQL 46: a signature for each review doctor (drawn or uploaded in admin).
-- Stored as a small PNG picture. Shown in admin and on that doctor's prescription PDFs.
-- Run after SQL 43. Safe to run more than once.
alter table public.review_doctors add column if not exists signature text;
alter table public.review_doctors add column if not exists signature_updated_at timestamptz;
alter table public.review_doctors drop constraint if exists review_doctors_signature_check;
alter table public.review_doctors add constraint review_doctors_signature_check
  check (signature is null or (signature like 'data:image/png;base64,%' and char_length(signature) <= 300000));
