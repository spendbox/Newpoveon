export const dynamic = "force-dynamic";
import { monthsText } from "@/lib/plan/perks";
import type { Metadata } from "next";
import { perkText } from "@/lib/help";
import { redirect } from "next/navigation";
import { features, site } from "@/config/site";
import { CardEmailToggle } from "./card-email-toggle";
import { Icon } from "@/components/icons";
import { ButtonLink, Notice } from "@/components/ui";
import type { Answers } from "@/lib/questions";
import { addDays, lagosDay } from "@/lib/plan/engine";
import { confirmPlanPayment, isActive, loadPlan, planHints } from "@/lib/plan/server";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { discountLabel } from "@/lib/plan/perks";
import { loadPlanSettings } from "@/lib/plan/settings";
import { PageHead } from "../panels";
import { PlanBuilder } from "./plan-builder";
import { PlanHome } from "./plan-home";
import { DailyCards } from "./daily-cards";
import { cardsFor } from "@/lib/cards/view";
import { loadPrefs } from "@/lib/rules-server";
import { goalTopics, respectKeeps, suggestGoals } from "@/lib/rules";
import { profileFrom } from "@/lib/cards/pick";
import { PlanRules } from "./plan-rules";
import { liveLibrary } from "@/lib/cards/overrides";
import type { Results } from "@/lib/scoring/results";
import { hasTalkedToPove } from "@/lib/checklist-server";
import Link from "next/link";
import { personalAim, personalExtras, personalWhy, planFocus } from "@/lib/plan/personal";

/** Morning, afternoon or evening, in Lagos time. */
function greeting(): string {
  const h = (new Date().getUTCHours() + 1) % 24;
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export const metadata: Metadata = { title: "My plan", robots: { index: false } };

/** A personal plan for moving, sleep, weight, eating and calm, with daily ticks and weekly check-ins. */
export default async function PlanPage({ searchParams }: PageProps<"/account/plan">) {
  if (!supabaseConfigured()) redirect("/account");
  const sp = await searchParams;
  const { user, history } = await getAccount();
  const reference = typeof sp.reference === "string" && /^PL-[A-Za-z0-9_-]{6,40}$/.test(sp.reference) ? sp.reference : null;
  let justPaid = false, payFailed = false;
  if (reference) {
    try {
      justPaid = (await confirmPlanPayment(reference, "verify")).paid;
      payFailed = !justPaid;
    } catch (e) {
      console.error("[plan confirm]", (e as Error).message);
      payFailed = true;
    }
  }
  // Your plan and daily cards start after your first talk with Dr. Pove, who builds them with you.
  if (!(await hasTalkedToPove(user.id).catch(() => true))) {
    return (
      <>
        <PageHead eyebrow="My plan" title="Your plan starts with Dr. Pove" sub="Talk to Dr. Pove first. He reads your health check, asks a few questions, then builds your plan and daily cards and puts them on your checklist." />
        <Link href="/account/dr-pove" className="flex max-w-xl items-center gap-4 rounded-[28px] bg-[#161B22] p-5 text-white">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFD166] text-[#161B22]"><Icon name="phone" size={22} strokeWidth={2.4} /></span>
          <span className="min-w-0 flex-1"><span className="block font-display text-[20px] leading-tight font-bold">Talk to Dr. Pove</span><span className="block text-[14px] text-white/70">A short voice call. Your plan appears on Home afterwards.</span></span>
          <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-[#FFD166]" />
        </Link>
      </>
    );
  }
  const settings = await loadPlanSettings();
  const perkLabel = discountLabel(settings.discount);
  const today = lagosDay();
  const loaded = await loadPlan(user.id, today);
  const active = isActive(loaded?.plan, today);
  const latest = history[0];
  const hints = planHints((latest?.answers ?? null) as Answers | null, latest?.results ?? null);
  const prefs = await loadPrefs(user.id);
  const suggested = suggestGoals(profileFrom((latest?.answers ?? null) as Answers | null, (latest?.results ?? null) as Results | null).flags);
  const cards = latest ? cardsFor((latest.answers ?? null) as Answers | null, (latest.results ?? null) as Results | null, user.id, today, respectKeeps(await liveLibrary(), prefs?.keep), goalTopics(prefs?.goals)) : null;
  const recheckDue = !!loaded?.plan.paid_until && loaded.plan.paid_until <= addDays(today, 5); // the last few days of the plan

  if (active && loaded && !features.planGoals) {
    const until = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${loaded.plan.paid_until}T12:00:00Z`));
    return (
      <>
        <PageHead eyebrow="My plan" title={greeting()} sub="Three cards picked for you every morning, from your own check." />
        {justPaid && <div className="mb-4"><Notice tone="good">You&apos;re all set. Your plan has started, and we&apos;ve emailed you the details.</Notice></div>}
        <PlanRules prefs={prefs} suggested={suggested} />
        {cards ? <DailyCards today={cards.today} more={cards.more} day={today} userKey={user.id} /> : <Notice>Take the check to get cards made for you.</Notice>}
        <section className="mt-2 flex flex-col gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
          <CardEmailToggle on={loaded.plan.reminders} />
          {recheckDue && <ButtonLink href="/account/retake" variant="secondary" icon="clipboard">Time for a new check: see how you&apos;ve changed</ButtonLink>}
          <p className="text-sm text-muted">{features.free ? "Take the check again any time, free: your cards update from your newest check." : <>Your plan runs until {until}. Until then, taking the check again is free, and your cards update from your newest check. It doesn&apos;t renew automatically.</>}</p>
        </section>
      </>
    );
  }

  if (active && loaded && sp.edit !== "1") {
    const answers = (latest?.answers ?? {}) as Answers;
    const personal = {
      checkDate: latest?.created_at ?? null,
      focus: planFocus(latest?.results ?? null),
      extras: personalExtras(latest?.results ?? null),
      goals: Object.fromEntries(loaded.goals.map((g) => [g.id, { why: personalWhy(g.area, answers, latest?.results ?? null), aim: personalAim({ area: g.area, settings: g.settings }) }])),
    };
    return (
      <>
        <PageHead eyebrow="My plan" title={greeting()} sub="Three cards picked for you every day, plus your weekly goals." />
        {justPaid && <div className="mb-4"><Notice tone="good">You&apos;re all set. Your plan starts this week, and we&apos;ve emailed you the details.</Notice></div>}
        <PlanRules prefs={prefs} suggested={suggested} />
        {cards && <DailyCards today={cards.today} more={cards.more} day={today} userKey={user.id} />}
        <h2 className="mb-4 text-[26px] leading-tight font-bold">Your weekly goals</h2>
        <PlanHome personal={personal} perkLabel={perkLabel} goals={loaded.goals} today={today} paidUntil={loaded.plan.paid_until!} startsOn={loaded.plan.starts_on ?? today} reminders={loaded.plan.reminders} recheckDue={recheckDue} />
      </>
    );
  }

  if (active && loaded) {
    return (
      <>
        <PageHead eyebrow="My plan" title="Change my plan" sub="Change what you're working on or how. Your progress so far is kept." />
        <div className="max-w-2xl">
          <PlanBuilder hints={hints} existing={loaded.goals.map((g) => ({ area: g.area, settings: g.settings }))} active expired={false} price={settings.price} perkLabel={perkLabel} />
        </div>
      </>
    );
  }

  // No active plan: it comes with a paid health check.
  const ended = loaded?.plan.status === "expired" || (loaded?.plan.status === "active" && !active);
  const ngn = `₦${settings.price.toLocaleString("en-NG")}`;
  return (
    <>
      <PageHead eyebrow="My plan" title={ended ? "Your plan has ended" : "Get your personal plan"} />
      {payFailed && <div className="mb-4"><Notice tone="warn">We couldn&apos;t confirm your payment. If you were charged, it will show here within a few minutes, or contact us at {site.legal.email}.</Notice></div>}
      {cards && <DailyCards today={cards.today} more={[]} day={today} userKey={user.id} locked />}
      <section className="max-w-2xl rounded-[var(--radius-xl)] border border-line bg-surface p-6">
        <p className="text-[17px] text-ink/85">
          {ended ? `Take a new check to see how your scores have moved and renew your plan for another ${monthsText(settings.months)}. Your history is kept.` : settings.price ? `Your plan comes with your health check. For ${ngn} you get your full results and a personal plan for ${monthsText(settings.months)}, made from them.` : "Your plan comes free with your health check: your full results and a personal plan made from them."}
        </p>
        <ul className="mt-4 flex flex-col gap-2 text-[15px]">
          {[...(features.planGoals ? ["Three new cards every morning, picked from your own check", "Move more, sleep better, lose weight, eat better or feel calmer: up to 3 at a time", "A daily check-off and a weekly review that adjusts your targets", "Sunday summaries and a midweek nudge by email"] : ["Three new cards every morning, picked from your own check", "New habits, food swaps, quick wins and 7-day challenges to tick off", "One of your cards by email every 5 days", "Cards you can share or save as pictures"]), ...(perkLabel ? [`${perkText(perkLabel)} while your plan is active`] : [])].map((x) => (
            <li key={x} className="flex gap-2"><Icon name="check" size={18} strokeWidth={2.6} className="mt-0.5 shrink-0 text-primary" />{x}</li>
          ))}
        </ul>
        <ButtonLink href={latest ? "/account/retake" : "/check"} className="mt-6" iconRight="arrowRight">{ended ? "Take a new check" : "Take the check"}{settings.price ? ` · ${ngn}` : ""}</ButtonLink>
      </section>
    </>
  );
}
