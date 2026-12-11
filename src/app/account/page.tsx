export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { EXTENDED_MIN_AGE, site } from "@/config/site";
import { Logo, Notice } from "@/components/ui";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "./data";
import { isActive, loadPlan } from "@/lib/plan/server";
import { discountLabel } from "@/lib/plan/perks";
import { loadPlanSettings } from "@/lib/plan/settings";
import { MemberId } from "@/components/member-id";
import { BioAgePromo } from "@/components/bio-age-promo";
import { SummaryVideo } from "@/components/video/summary-video";
import { labForSummary } from "@/lib/video/lab";
import { bodyNumbers, validDob } from "@/lib/numbers";
import { bioAgeOffer, myBioAges, myMemberCode } from "@/lib/bioage/server";
import { FocusSection, NoChecksYet, PageHead } from "./panels";
import { HomeBoxes, type Box } from "./home-boxes";
import { displayValue } from "@/lib/scoring/results";
import { KIND_LOOK } from "@/components/daily-card";
import { cardsFor } from "@/lib/cards/view";
import { loadPrefs } from "@/lib/rules-server";
import { goalTopics, hasPrefs, respectKeeps, whyLabel } from "@/lib/rules";
import { SetUpPlan, TodayChecklist } from "./today-checklist";
import { liveLibrary } from "@/lib/cards/overrides";
import { lagosDay } from "@/lib/plan/engine";
import type { Answers } from "@/lib/questions";
import { profileFrom } from "@/lib/cards/pick";
import { checkinStatus } from "@/lib/checkins";
import { latestByKind, listMembers } from "@/lib/family/server";
import { ageText, memberActive, RELATION_LABEL, toolsFor } from "@/lib/family/members";
import { familyPlan } from "@/lib/family/plan";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { FamilyBoxes } from "./family-boxes";
import { Avatar, PeopleSwitcher } from "./people-switcher";
import { NeedsYou, type Need } from "./needs-you";
import { MemberOverview } from "./family/member-overview";
import { ToolsForYou } from "./tools-for-you";
import { loadPeople } from "@/lib/tools/people-server";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  if (!supabaseConfigured()) {
    return (
      <main className="mx-auto w-full max-w-[430px] px-6 pt-7">
        <Logo />
        <h1 className="mt-6 text-[30px]">My account</h1>
        <div className="mt-4"><Notice tone="warn">Accounts aren&apos;t switched on yet.</Notice></div>
      </main>
    );
  }
  const { p } = await searchParams;
  const { user, history } = await getAccount();
  const loaded = await loadPlan(user.id).catch(() => null);
  const active = !!loaded && isActive(loaded.plan);
  const [bio, code, offer, settings, family] = await Promise.all([
    myBioAges(), myMemberCode(user.id), bioAgeOffer(user.id).catch(() => ({ price: 125000, member: null })),
    loadPlanSettings().catch(() => null), listMembers(user.id).catch(() => []),
  ]);
  // What tools know about each person, for "Tools for you" suggestions.
  const toolPeople = await loadPeople(user.id).catch(() => []);
  const toolPerson = (id: string) => toolPeople.find((x) => x.id === id);
  const perk = active || !settings ? null : discountLabel(settings.discount);
  const familyPrice = settings?.familyPrice ?? 750;
  const latest = history[0];
  const fmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: site.timeZone });
  const today = lagosDay();

  // Everyone you look after: their latest checks and plan, for the switcher and the "waiting" list.
  const people = await Promise.all(family.map(async (m) => {
    const latest = await latestByKind(user.id, m.id).catch(() => ({}));
    const paid = memberActive(m, today);
    const started = toolsFor(m).some((k) => k in latest);
    const plan = familyPlan(m, latest, today);
    const flag = !started ? "start" as const : !paid && m.paid_until ? "renew" as const : plan.some((x) => x.tone === "act") ? "act" as const : null;
    return { member: m, latest, paid, started, plan, flag };
  }));
  const chosen = typeof p === "string" ? people.find((x) => x.member.id === p) : undefined;
  const switcher = <PeopleSwitcher people={people.map(({ member, flag }) => ({ member, flag }))} selected={chosen?.member.id ?? null} />;

  // A loved one is selected: the whole dashboard is about them.
  if (chosen) {
    const m = chosen.member;
    return (
      <>
        {switcher}
        <header className="mb-6 flex items-center gap-4">
          <Avatar id={m.id} name={m.name} size={64} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold tracking-[0.06em] text-primary uppercase">{RELATION_LABEL[m.relation]} · {ageText(m.dob)}</p>
            <h1 className="mt-0.5 truncate text-[30px] leading-[1.05] font-bold md:text-4xl">{m.name}</h1>
            <p className="mt-1 text-sm text-muted">{chosen.paid && m.paid_until ? `Active until ${fmt.format(new Date(`${m.paid_until}T12:00:00Z`))}` : m.paid_until ? "Month ended" : chosen.started ? "Results waiting for payment" : "Not started yet"}</p>
          </div>
          <Link href={`/account/family/${m.id}`} className="hidden min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong px-4 text-sm font-semibold whitespace-nowrap hover:bg-surface sm:inline-flex"><Icon name="edit" size={15} strokeWidth={2.2} /> Details</Link>
        </header>
        <MemberOverview member={m} latest={chosen.latest} paid={chosen.paid} price={familyPrice} today={today} />
        <ToolsForYou person={toolPerson(m.id)} className="mt-10" />
        <Link href={`/account/family/${m.id}`} className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink sm:hidden"><Icon name="edit" size={15} strokeWidth={2.2} /> Change {m.name}&apos;s details</Link>
      </>
    );
  }

  // What's waiting for each loved one: one line each, the most urgent thing.
  const familyNeeds: Need[] = people.flatMap(({ member: m, started, paid, plan }): Need[] => {
    const href = `/account?p=${m.id}`;
    const person = { id: m.id, name: m.name };
    if (!started) return [{ href, person, title: `Start ${m.name}'s check`, note: "Free to fill in", tone: "check" }];
    if (!paid && m.paid_until) return [{ href, person, title: `Renew ${m.name}'s month`, note: "Checks and plan are paused", tone: "check" }];
    const top = plan.find((x) => x.tone === "act") ?? plan.find((x) => x.tone === "check");
    return top ? [{ href, person, title: top.title.includes(m.name) ? top.title : `${m.name}: ${top.title}`, note: top.detail, tone: top.tone === "act" ? "act" : "check" }] : [];
  });
  const answers = (latest?.answers ?? {}) as Answers;
  const dob = typeof answers.dob === "string" && validDob(answers.dob, today) ? answers.dob : null;
  const numbersBox: Box = {
    href: dob ? `/numbers?d=${dob}` : "/numbers", icon: "heart", label: "Your body in numbers", look: "dark", wide: true,
    value: dob ? `${bodyNumbers({ dob }, today).beatsText} heartbeats` : "How many heartbeats?",
    note: "Breaths, sleep, steps and more. Get a card to share.",
  };

  if (!latest) {
    // No check of their own yet. Someone who came to look after family sees their family first.
    return family.length ? (
      <>
        {switcher}
        <PageHead eyebrow="Your dashboard" title="Hello" sub="Tap a person above to see their plan and checks. Your own check is waiting whenever you're ready." />
        <NeedsYou needs={familyNeeds} />
        <ToolsForYou person={toolPerson("me")} className="mt-10" />
        <div className="mt-10"><NoChecksYet /></div>
      </>
    ) : (
      <>
        {switcher}
        <PageHead eyebrow="Your health dashboard" title="Hello" />
        <div className="mb-6"><HomeBoxes boxes={[numbersBox]} /></div>
        <NoChecksYet />
        <ToolsForYou person={toolPerson("me")} className="mt-10" />
        <h2 className="mt-10 mb-3 text-[22px] font-bold">Looking after someone else?</h2>
        <FamilyBoxes members={family} today={today} price={familyPrice} />
      </>
    );
  }

  const r = latest.results;
  const status = (id: string) => r.cards.find((c) => c.id === id);
  const prefs = await loadPrefs(user.id);
  const cards = cardsFor(answers, r, user.id, today, respectKeeps(await liveLibrary(), prefs?.keep), goalTopics(prefs?.goals));
  const todayCard = cards.today[0];
  const due = checkinStatus(history, profileFrom(answers, r)).filter((x) => x.due).length;
  const attention = r.cards.filter((c) => c.status !== "good").length;
  const checkupsDue = r.reminders.filter((x) => !x.done).length;
  const until = active && loaded?.plan.paid_until ? fmt.format(new Date(`${loaded.plan.paid_until}T12:00:00Z`)) : null;
  const heart = status("heart"), bp = status("bp");

  // 1. Right now: things to do, and the card to share.
  const now: Box[] = [
    ...(!active ? [todayCard
      ? { href: "/account/plan", icon: KIND_LOOK[todayCard.kind].icon, label: "Your card for today", value: todayCard.title, look: todayCard.kind, wide: true, note: "Your first card is free" } as Box
      : { href: "/account/plan", icon: "target", label: "Your daily cards", value: "Picked from your check", wide: true } as Box] : []),
    numbersBox,
  ];
  // Waiting for you: your own to-dos first, then one line per loved one.
  const myNeeds: Need[] = [
    ...r.cards.filter((c) => c.status === "act").slice(0, 2).map((c): Need => ({ href: "/account/results", icon: "alert", title: `Look at your ${c.topic.toLowerCase()} result`, note: c.next.label, tone: "act" })),
    ...(due ? [{ href: "/account/checkin", icon: "calendar", title: `${due} check-in${due === 1 ? "" : "s"} due`, note: "A minute or two each", tone: "check" } as Need] : []),
    ...(checkupsDue ? [{ href: "/account/checkups", icon: "shield", title: `${checkupsDue} check-up${checkupsDue === 1 ? "" : "s"} worth booking`, note: "Tests for your age and sex", tone: "check" } as Need] : []),
  ];
  // 2. Your health at a glance.
  const health: Box[] = [
    { href: "/learn/heart", icon: "heart", label: "Heart age", tone: heart?.status,
      value: r.heart ? `${r.heart.heartAge.kind === "below" ? "Under " : r.heart.heartAge.kind === "above" ? "Over " : ""}${r.heart.heartAge.value}` : r.age < EXTENDED_MIN_AGE ? `From ${EXTENDED_MIN_AGE}` : heart?.value ?? "Not yet",
      note: r.heart ? `You're ${Math.floor(r.age)}` : undefined },
    { href: "/account/progress", icon: "sun", label: "Wellbeing", tone: status("wellbeing")?.status,
      value: r.wellbeing ? `${r.wellbeing.score}/100` : "Add it", note: r.wellbeing ? "Last 2 weeks" : "1 minute" },
    { href: "/learn/bp", icon: "gauge", label: "Blood pressure", tone: bp?.status, value: bp ? displayValue(bp) : "Not yet" },
    { href: "/account/bio-age", icon: "dna", label: "Biological age", value: bio[0] ? `${Math.round(bio[0].pheno_age)}` : "Not tested", note: bio[0] ? `Real age ${Math.floor(bio[0].age_years)}` : "Home blood test" },
    { href: "/account/results", icon: "clipboard", label: "All results", value: attention ? `${attention} to look at` : "All good", note: `Checked ${fmt.format(new Date(latest.created_at))}`, wide: true },
    { href: "/account/progress", icon: "chart", label: "Progress", value: `${history.length} check${history.length === 1 ? "" : "s"}`, note: "Your trends over time", wide: true },
  ];
  // 3. Your plan and services.
  const more: Box[] = [
    active
      ? { href: "/account/plan", icon: "target", label: "My plan", value: "Active", note: `Until ${until}` }
      : { href: "/account/retake", icon: "target", label: "My plan", value: "Renew", look: "sun", note: perk ? `Cards, check-ins and ${perk}` : "Cards, check-ins and perks" },
    { href: "/home-tests", icon: "flask", label: "Lab tests", value: "At home", note: "We come to you" },
    { href: "/medication", icon: "box", label: "Medicines", value: "Delivered", note: "Even hard-to-find ones" },
    { href: "/doctor", icon: "chat", label: "Get help", value: "Ask our team" },
  ];
  return (
    <>
      {switcher}
      <PageHead eyebrow="Your health dashboard" title="Hello again" sub={<>Last check {fmt.format(new Date(latest.created_at))}{whyLabel(prefs) && <><br /><span className="font-semibold text-ink">You&apos;re doing this to: {whyLabel(prefs)}</span></>}</>} />
      <SummaryVideo results={r} lab={labForSummary(bio[0], today)} className="mb-4" />
      {active && (hasPrefs(prefs) ? <TodayChecklist cards={cards.today} day={today} userKey={user.id} goals={prefs.goals} /> : <SetUpPlan />)}
      <div className={active ? "mt-4" : ""}><HomeBoxes boxes={now} /></div>
      <div className="mt-8"><NeedsYou needs={[...myNeeds, ...familyNeeds].slice(0, 7)} /></div>
      <ToolsForYou person={toolPerson("me")} className="mt-10" />
      <h2 className="mt-10 mb-3 text-[22px] font-bold">Your health at a glance</h2>
      <HomeBoxes boxes={health} />
      {!family.length && (
        <>
          <h2 className="mt-10 mb-3 text-[22px] font-bold">Look after your family too</h2>
          <FamilyBoxes members={family} today={today} price={familyPrice} />
        </>
      )}
      <div className="mt-10"><FocusSection results={r} /></div>
      <h2 className="mt-10 mb-3 text-[22px] font-bold">Your plan and services</h2>
      <HomeBoxes boxes={more} />
      {!bio[0] && (
        <div className="-mx-1 mt-10">
          <BioAgePromo state={{ kind: "member", code }} price={offer.price} memberPrice={offer.member} />
        </div>
      )}
      {code && <div className="mt-8"><MemberId code={code} compact /></div>}
    </>
  );
}
