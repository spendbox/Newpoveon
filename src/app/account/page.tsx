export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { site } from "@/config/site";
import { Logo, Notice } from "@/components/ui";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "./data";
import { weekScore } from "@/lib/plan/engine";
import { isActive, loadPlan } from "@/lib/plan/server";
import { discountLabel } from "@/lib/plan/perks";
import { loadPlanSettings } from "@/lib/plan/settings";
import { MemberId } from "@/components/member-id";
import { BioAgePromo } from "@/components/bio-age-promo";
import { NumbersLink } from "@/components/numbers-link";
import { bioAgeOffer, myBioAges, myMemberCode } from "@/lib/bioage/server";
import { OverviewPanel, PageHead } from "./panels";
import { PersonalityTile } from "@/components/personality-card";
import { myPersonality } from "./personality/data";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { KIND_LOOK } from "@/components/daily-card";
import { cardsFor } from "@/lib/cards/view";
import { liveLibrary } from "@/lib/cards/overrides";
import { lagosDay } from "@/lib/plan/engine";
import type { Answers } from "@/lib/questions";
import { profileFrom } from "@/lib/cards/pick";
import { checkinStatus } from "@/lib/checkins";
import { CheckinList } from "./checkin-list";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };

export default async function AccountPage() {
  if (!supabaseConfigured()) {
    return (
      <main className="mx-auto w-full max-w-[430px] px-6 pt-7">
        <Logo />
        <h1 className="mt-6 text-[30px]">My account</h1>
        <div className="mt-4"><Notice tone="warn">Accounts aren&apos;t switched on yet.</Notice></div>
      </main>
    );
  }
  const { user, history } = await getAccount();
  const loaded = await loadPlan(user.id).catch(() => null);
  const planSummary = loaded && isActive(loaded.plan)
    ? { active: true, until: loaded.plan.paid_until, week: loaded.goals[0]?.progress.week ?? 1, pct: (() => { const s = weekScore(loaded.goals.map((g) => g.progress)); return s.needed ? Math.round((s.done / s.needed) * 100) : 0; })() }
    : { active: false, perk: discountLabel((await loadPlanSettings()).discount) };
  const [bio, code, offer, persona] = await Promise.all([myBioAges(), myMemberCode(user.id), bioAgeOffer(user.id).catch(() => ({ price: 125000, member: null })), myPersonality(history)]);
  const latest = history[0];
  const fmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: site.timeZone });
  return (
    <>
      <PageHead eyebrow="Your health dashboard" title="Hello again" sub={latest ? `Last check ${fmt.format(new Date(latest.created_at))}` : undefined} />
      {latest && <TodayTeaser card={cardsFor(latest.answers as Answers, latest.results, user.id, lagosDay(), await liveLibrary()).today[0]} />}
      {latest && checkinStatus(history, profileFrom(latest.answers as Answers, latest.results)).some((x) => x.due) && (
        <section className="mb-8" aria-labelledby="checkins-due">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 id="checkins-due" className="text-xl font-semibold">Time for a check-in</h2>
            <Link href="/account/checkin" className="text-sm font-semibold whitespace-nowrap text-primary hover:underline">All check-ins</Link>
          </div>
          <CheckinList compact items={checkinStatus(history, profileFrom(latest.answers as Answers, latest.results))} />
        </section>
      )}
      <OverviewPanel history={history} plan={planSummary} />
      <div className="-mx-1 mt-2">
        <BioAgePromo state={bio[0] ? { kind: "result", code, bio: bio[0].pheno_age, real: bio[0].age_years } : { kind: "member", code }} price={offer.price} memberPrice={offer.member} />
      </div>
      {persona && <div className="mt-6"><PersonalityTile id={persona} /></div>}
      <div className="mt-4"><NumbersLink personality={persona} dob={(latest?.answers as { dob?: unknown } | undefined)?.dob} /></div>
      {code && <div className="mt-8"><MemberId code={code} compact /></div>}
    </>
  );
}

/** Today's first card, as a doorway into the plan page. */
function TodayTeaser({ card: c }: { card?: { title: string; kind: keyof typeof KIND_LOOK } }) {
  if (!c) return null;
  const look = KIND_LOOK[c.kind];
  return (
    <Link href="/account/plan" className={`mb-8 flex items-center gap-4 rounded-[24px] p-5 transition-transform hover:-translate-y-0.5 ${look.bg} ${look.ink}`}>
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${look.soft}`}><Icon name={look.icon} size={24} strokeWidth={2.2} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold tracking-[0.08em] uppercase opacity-70">Your 3 cards for today</span>
        <span className="mt-0.5 block font-display text-[19px] leading-snug font-bold">{c.title}</span>
      </span>
      <Icon name="arrowRight" size={22} strokeWidth={2.2} className="shrink-0" />
    </Link>
  );
}
