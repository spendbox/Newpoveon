import { sendEmail } from "@/lib/email";
import { sweepReviews } from "@/lib/doctors/reviews";
import { addDays, lagosDay, weekdayOf } from "@/lib/plan/engine";
import { expirePlans, loadPlan, nextWeekDay, nudgeEmail, renewalEmail, weeklyEmail, type PlanRow } from "@/lib/plan/server";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { features } from "@/config/site";
import { loadPlanSettings } from "@/lib/plan/settings";
import { cardEmail, checkinEmail } from "@/lib/cards/email";
import { CHECKINS, checkinStatus } from "@/lib/checkins";
import { profileFrom } from "@/lib/cards/pick";
import { liveLibrary } from "@/lib/cards/overrides";
import { dayNumber } from "@/lib/cards/pick";
import { cardsFor } from "@/lib/cards/view";
import { loadPrefsFor } from "@/lib/rules-server";
import { goalTopics, respectKeeps } from "@/lib/rules";
import type { Answers } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Runs once a day at 6pm Lagos time (Vercel Cron, see vercel.json).
 * Every day: one daily card by email to members whose plan started a multiple of 5 days ago.
 * Only with weekly goals switched on (features.planGoals): Sunday week in review and Wednesday nudge.
 * Vercel sends "Authorization: Bearer CRON_SECRET"; anything else is refused.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorised", { status: 401 });
  if (!supabaseConfigured()) return Response.json({ ok: false, reason: "no database" });
  const today = lagosDay();
  const wd = weekdayOf(today);
  await expirePlans(today);
  // Doctor reviews nobody opened in time move to the next doctor.
  await sweepReviews().catch(() => 0);
  const sb = supabaseAdmin();
  // Family checks started without paying: forget the answers after 7 days.
  await sb.from("plan_purchases").update({ pending: null }).eq("kind", "family").eq("status", "pending").not("pending", "is", null)
    .lt("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString()).then(() => null, () => null);

  // Renewal reminder before the plan ends: 14 days ahead for plans of 3 months or more, 5 days ahead for shorter ones.
  let sent = 0;
  const { months } = await loadPlanSettings();
  const ahead = months >= 3 ? 14 : 5;
  const { data: ending } = await sb.from("plans").select("user_id, paid_until").eq("status", "active").eq("paid_until", addDays(today, ahead));
  if (ending?.length) {
    const { data: ppl } = await sb.from("profiles").select("id, email, full_name").in("id", ending.map((p) => p.user_id));
    for (const p of ending) {
      const person = ppl?.find((x) => x.id === p.user_id);
      if (!person?.email) continue;
      const m = renewalEmail(p.paid_until, person.full_name, ahead);
      if (await sendEmail(person.email, m.subject, m.html, m.text)) sent++;
    }
  }
  sent += await sendCheckinReminders();
  if (!features.planGoals) {
    sent += await sendCardEmails(today);
    return Response.json({ ok: true, sent });
  }
  if (wd !== 0 && wd !== 3) return Response.json({ ok: true, sent });

  const { data: plans } = await sb.from("plans").select("*").eq("status", "active").eq("reminders", true).gte("paid_until", today);
  const ids = (plans ?? []).map((p) => p.user_id);
  const { data: people } = ids.length ? await sb.from("profiles").select("id, email, full_name").in("id", ids) : { data: [] };
  const who = new Map((people ?? []).map((p) => [p.id, p as { email: string; full_name: string | null }]));
  for (const plan of (plans ?? []) as PlanRow[]) {
    const row = { ...plan, profiles: who.get(plan.user_id) };
    if (!row.profiles?.email) continue;
    try {
      if (wd === 0 && row.last_weekly_email === today) continue;
      if (wd === 3 && row.last_nudge_email === today) continue;
      const now = await loadPlan(row.user_id, today);
      if (!now?.goals.length) continue;
      if (wd === 0) {
        const next = await loadPlan(row.user_id, nextWeekDay(today));
        const m = weeklyEmail(now.goals, next?.goals ?? [], row.profiles!.full_name);
        if (await sendEmail(row.profiles!.email, m.subject, m.html, m.text)) { sent++; await sb.from("plans").update({ last_weekly_email: today }).eq("id", row.id); }
      } else if (now.goals.every((g) => g.progress.thisWeek.done === 0)) {
        const m = nudgeEmail(now.goals, row.profiles!.full_name);
        if (await sendEmail(row.profiles!.email, m.subject, m.html, m.text)) { sent++; await sb.from("plans").update({ last_nudge_email: today }).eq("id", row.id); }
      }
    } catch (e) {
      console.error("[cron plan]", row.id, (e as Error).message);
    }
  }
  return Response.json({ ok: true, sent });
}

/** One card every 5 days, counted from the day the plan started. The card is that day's first card on their plan page. */
async function sendCardEmails(today: string): Promise<number> {
  const sb = supabaseAdmin();
  const { data: plans } = await sb.from("plans").select("user_id, starts_on").eq("status", "active").eq("reminders", true).gte("paid_until", today);
  const due = (plans ?? []).filter((p) => {
    if (!p.starts_on) return false;
    const n = dayNumber(today) - dayNumber(p.starts_on);
    return n > 0 && n % 5 === 0;
  });
  if (!due.length) return 0;
  const library = await liveLibrary();
  const { data: people } = await sb.from("profiles").select("id, email, full_name").in("id", due.map((p) => p.user_id));
  const prefs = await loadPrefsFor(due.map((p) => p.user_id));
  let sent = 0;
  for (const p of due) {
    const person = people?.find((x) => x.id === p.user_id);
    if (!person?.email) continue;
    try {
      const { data: rows } = await sb.from("screenings").select("answers, results").eq("user_id", p.user_id).order("created_at", { ascending: false }).limit(1);
      const latest = rows?.[0];
      if (!latest) continue;
      const card = cardsFor(latest.answers as Answers, latest.results as Results, p.user_id, today, respectKeeps(library, prefs.get(p.user_id)?.keep), goalTopics(prefs.get(p.user_id)?.goals)).today[0];
      if (!card) continue;
      const m = cardEmail(card, person.full_name);
      if (await sendEmail(person.email, m.subject, m.html, m.text)) sent++;
    } catch (e) {
      console.error("[cron cards]", p.user_id, (e as Error).message);
    }
  }
  return sent;
}

/** On the day a check-in becomes due (e.g. 14 days after the last wellbeing answers), one short email. */
async function sendCheckinReminders(): Promise<number> {
  const sb = supabaseAdmin();
  const today = lagosDay();
  const { data: plans } = await sb.from("plans").select("user_id").eq("status", "active").eq("reminders", true).gte("paid_until", today);
  if (!plans?.length) return 0;
  const { data: people } = await sb.from("profiles").select("id, email, full_name").in("id", plans.map((p) => p.user_id));
  let sent = 0;
  for (const p of plans) {
    const person = people?.find((x) => x.id === p.user_id);
    if (!person?.email) continue;
    try {
      const { data: rows } = await sb.from("screenings").select("created_at, consent_text, answers, results").eq("user_id", p.user_id).order("created_at", { ascending: false }).limit(30);
      if (!rows?.length) continue;
      const status = checkinStatus(rows, profileFrom(rows[0].answers as Answers, rows[0].results as Results));
      const dueToday = status.filter((x) => x.daysAgo === x.every);
      if (!dueToday.length) continue;
      const m = checkinEmail(dueToday.map((x) => CHECKINS[x.id].title), person.full_name);
      if (await sendEmail(person.email, m.subject, m.html, m.text)) sent++;
    } catch (e) {
      console.error("[cron checkins]", p.user_id, (e as Error).message);
    }
  }
  return sent;
}
