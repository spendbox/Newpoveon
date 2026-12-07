-- =====================================================================================
-- SQL 25: Paying for family members (run AFTER 20261208000000_family.sql)
--  * Each family member is paid for monthly. The price is set in Admin -> Consults and fees
--    (starts at N750 a month).
--  * family_members.paid_until: the last day checks can be run for them. Past results stay viewable.
--  * plan_purchases records family payments too (kind = 'family'). For someone who started a
--    check without an account, "pending" holds their answers until they pay; it is cleared once
--    paid, and after 7 days if they never pay.
-- Safe to run more than once.
-- =====================================================================================

alter table public.booking_settings add column if not exists family_price_naira int not null default 750;

alter table public.family_members add column if not exists paid_until date;

alter table public.plan_purchases add column if not exists family_member_id uuid references public.family_members (id) on delete set null;
alter table public.plan_purchases add column if not exists pending jsonb;
alter table public.plan_purchases drop constraint if exists plan_purchases_kind_check;
alter table public.plan_purchases add constraint plan_purchases_kind_check check (kind in ('plan', 'check', 'family'));
