-- =====================================================================================
-- SQL 22: Fix plan end dates (run AFTER 20261205000000_monthly_plan.sql)
--  * Older payments added a whole year, or added time on top of a plan that was still running.
--  * This puts every active plan back to: last payment date + the plan length set in
--    Admin -> Check price and plan (1 month after SQL 21). Plans with no recorded payment
--    get the plan length from today.
--  * It only ever shortens an end date, never lengthens one.
-- Safe to run more than once.
-- =====================================================================================

update public.plans p
set paid_until = least(
      p.paid_until,
      (
        coalesce(
          (select (max(pp.paid_at) at time zone 'Africa/Lagos')::date
             from public.plan_purchases pp
            where pp.user_id = p.user_id and pp.status = 'paid'),
          (now() at time zone 'Africa/Lagos')::date
        )
        + make_interval(months => coalesce((select plan_months from public.booking_settings where id = 1), 1))
      )::date
    ),
    updated_at = now()
where p.status = 'active' and p.paid_until is not null;

-- Show the result: each active plan and its new end date.
select p.user_id, pr.email, p.paid_until
from public.plans p left join public.profiles pr on pr.id = p.user_id
where p.status = 'active'
order by p.paid_until;
