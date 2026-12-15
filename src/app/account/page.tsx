export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { features, site } from "@/config/site";
import { Logo, Notice } from "@/components/ui";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "./data";
import { isActive, loadPlan } from "@/lib/plan/server";
import { discountLabel } from "@/lib/plan/perks";
import { loadPlanSettings } from "@/lib/plan/settings";
import { bodyNumbers, validDob } from "@/lib/numbers";
import { NoChecksYet } from "./panels";
import { HomeBoxes, type Box } from "./home-boxes";
import { cardsFor } from "@/lib/cards/view";
import { loadPrefs } from "@/lib/rules-server";
import { goalTopics, hasPrefs, respectKeeps, whyLabel } from "@/lib/rules";
import { SetUpPlan, TodayChecklist } from "./today-checklist";
import { liveLibrary } from "@/lib/cards/overrides";
import { lagosDay } from "@/lib/plan/engine";
import type { Answers } from "@/lib/questions";
import { profileFrom } from "@/lib/cards/pick";
import { checkinStatus } from "@/lib/checkins";
import { myBioAges } from "@/lib/bioage/server";
import { CheckinList } from "./checkin-list";
import { latestByKind, listMembers } from "@/lib/family/server";
import { ageText, memberActive, RELATION_LABEL, toolsFor } from "@/lib/family/members";
import { familyPlan } from "@/lib/family/plan";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { FamilyBoxes } from "./family-boxes";
import { Avatar } from "./people-switcher";
import { NeedsYou, type Need } from "./needs-you";
import { MemberOverview } from "./family/member-overview";
import { ToolsForYou } from "./tools-for-you";
import { Greeting, HealthRing, NextCard, type Next } from "./home-panels";
import { WeekStrip } from "./week-strip";
import { suggestTools } from "@/lib/tools/suggest";
import { toolBySlug } from "@/lib/tools/registry";
import { loadPeople } from "@/lib/tools/people-server";
import { myFamilies, familyView } from "@/lib/families/server";
import { myDoctorCount } from "@/lib/doctors/server";
import { getAvatar } from "@/lib/profile/avatar";
import { PoveCallCard } from "./pove-call-card";
import { PovePlan } from "./pove-plan";
import { callSummary, currentPlan } from "@/lib/pove-call/server";
import { FamilySwitcher, type HomeFamily } from "./families-home";
import { familySuggestions } from "@/lib/families/summary";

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
  const [settings, family] = await Promise.all([
    loadPlanSettings().catch(() => null), listMembers(user.id).catch(() => []),
  ]);  // What tools know about each person, for "Tools for you" suggestions.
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
  const [meArt, doctorCount] = await Promise.all([getAvatar(user.id).catch(() => null), features.doctors ? myDoctorCount(user.id).catch(() => 0) : 0]);
  // Families first: each one is a group in the row at the top, with the people in it.
  const homeFamilies: HomeFamily[] = await (async () => {
    try {
      const fams = await myFamilies(user.id);
      return await Promise.all(fams.map(async (f) => ({ id: f.id, name: f.name, icon: f.icon, people: await familyView(f.id, user.id) })));
    } catch { return []; }
  })();
  const placed = new Set(homeFamilies.flatMap((f) => f.people.map((x) => x.key)));
  const flags = Object.fromEntries(people.map(({ member, flag }) => [member.id, flag]));
  // The plan from the last call with Dr Pove, while it runs. It takes the place of the "Talk to Dr Pove" card.
  const plan = await currentPlan(user.id).catch(() => null);
  const pove = plan
    ? <PovePlan callId={plan.call.id} headline={callSummary(plan.call)?.headline || "After your call"} view={plan.view} urgent={plan.call.see_doctor === "emergency"} />
    : <PoveCallCard />;
  const switcher = <FamilySwitcher families={homeFamilies} loose={people.filter(({ member }) => !placed.has(member.id)).map(({ member, flag }) => ({ member, flag }))} selected={chosen?.member.id ?? null} flags={flags} meArt={meArt} doctors={doctorCount} />;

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
            <p className="mt-1 text-sm text-muted">{chosen.paid && m.paid_until ? `Active until ${fmt.format(new Date(`${m.paid_until}T12:00:00Z`))}` : chosen.started ? "Checks done" : "Not started yet"}</p>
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
  // What the people you share a family with have chosen to show: the top suggestion per family.
  const circleNeeds: Need[] = homeFamilies.flatMap((f): Need[] => {
    const s = familySuggestions(f.people, f.id)[0];
    return s ? [{ href: s.href, title: s.title, note: `${f.name} · ${s.note}`, icon: "family", tone: s.tone }] : [];
  });
  const answers = (latest?.answers ?? {}) as Answers;
  const dob = typeof answers.dob === "string" && validDob(answers.dob, today) ? answers.dob : null;
  const numbersHref = dob ? `/numbers?d=${dob}` : "/numbers";
  const numbersBox: Box = {
    href: numbersHref, icon: "heart", label: "Your body in numbers", look: "dark", wide: true,
    value: dob ? `${bodyNumbers({ dob }, today).beatsText} heartbeats` : "How many heartbeats?",
    note: "Breaths, sleep, steps and more. Get a card to share.",
  };

  if (!latest) {
    // No check of their own yet. Someone who came to look after family sees their family first.
    return family.length ? (
      <>
        <Greeting sub="Tap a person to see their plan" />
        {switcher}
        {plan && pove}
        <NeedsYou needs={familyNeeds} />
        <ToolsForYou person={toolPerson("me")} className="mt-10" />
        <div className="mt-10"><NoChecksYet /></div>
      </>
    ) : (
      <>
        <Greeting />
        {switcher}
        {pove}
        <div className="mb-6"><HomeBoxes boxes={[numbersBox]} /></div>
        <NoChecksYet />
        <ToolsForYou person={toolPerson("me")} className="mt-10" />
        <h2 className="mt-10 mb-3 text-[22px] font-bold">Looking after someone else?</h2>
        <FamilyBoxes members={family} today={today} price={familyPrice} />
      </>
    );
  }

  const r = latest.results;
  const prefs = await loadPrefs(user.id);
  const cards = cardsFor(answers, r, user.id, today, respectKeeps(await liveLibrary(), prefs?.keep), goalTopics(prefs?.goals));
  const todayCard = cards.today[0];
  const checkins = checkinStatus(history, profileFrom(answers, r));
  const due = checkins.filter((x) => x.due).length;
  const bio = (await myBioAges().catch(() => []))[0] ?? null;
  const checkupsDue = r.reminders.filter((x) => !x.done).length;
  const tools = toolPerson("me");
  const topTool = tools ? suggestTools(tools)[0] : undefined;

  // Waiting for you: your own to-dos first, then one line per loved one.
  const myNeeds: Need[] = [
    ...r.cards.filter((c) => c.status === "act").slice(0, 2).map((c): Need => ({ href: "/account/results", icon: "alert", title: `Look at your ${c.topic.toLowerCase()} result`, note: c.next.label, tone: "act" })),
    ...(due ? [{ href: "#checkins", icon: "calendar", title: `${due} check-in${due === 1 ? "" : "s"} due`, note: "A minute or two each", tone: "check" } as Need] : []),
    ...(checkupsDue ? [{ href: "/account/tests", icon: "flask", title: `${checkupsDue} test${checkupsDue === 1 ? "" : "s"} worth doing`, note: "Tests for your age and sex", tone: "check" } as Need] : []),
    ...(!active ? [{ href: "/account/retake", icon: "target", title: "Renew your plan", note: perk ? `Daily cards, check-ins and ${perk}` : "Daily cards, check-ins and perks", tone: "check" } as Need] : []),
  ];

  // Next for you: the single most useful thing to do now. It isn't repeated in the list below.
  const act = r.cards.find((c) => c.status === "act");
  const tool = topTool && toolBySlug(topTool.slug);
  const next: Next = act
    ? { eyebrow: "Next for you", title: `Look at your ${act.topic.toLowerCase()} result`, note: act.next.label, href: "/account/results", cta: "See what to do" }
    : due
      ? { eyebrow: "Next for you", title: `${due === 1 ? "Your check-in is" : `${due} check-ins are`} due`, note: "A minute or two each, to see how you're doing.", href: "/account/checkin", cta: "Start" }
      : active && todayCard
        ? { eyebrow: "Your card for today", title: todayCard.title, href: "/account/plan", cta: "Open today's card" }
        : tool
          ? { eyebrow: "Next for you", title: tool.name, note: topTool!.reason, href: `/tools/${tool.slug}?for=me`, cta: "Start", side: tool.time }
          : { eyebrow: "Next for you", title: "See your full results", note: "What each number means, and what to do next.", href: "/account/results", cta: "Open" };
  const waiting = [...myNeeds.filter((n) => n.href !== next.href), ...familyNeeds, ...circleNeeds].slice(0, 5);

  return (
    <>
      <Greeting sub={whyLabel(prefs) ? `You're doing this to: ${whyLabel(prefs)}` : undefined} />
      {switcher}
      {pove}
      <div className="grid gap-3 md:grid-cols-[1.35fr_1fr] md:gap-4">
        <NextCard next={next} />
        <div className="flex flex-col gap-3 md:gap-4">
          <HealthRing cards={r.cards} />
          <WeekStrip />
        </div>
      </div>
      {active && <div className="mt-4">{hasPrefs(prefs) ? <TodayChecklist cards={cards.today} day={today} userKey={user.id} goals={prefs.goals} /> : <SetUpPlan />}</div>}
      <div className="mt-4"><NeedsYou needs={waiting} /></div>
      <Link href="/account/bio-age" className="mt-4 flex items-center gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-4 transition hover:shadow-[var(--shadow-md)]">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-primary-soft text-primary"><Icon name="dna" size={24} strokeWidth={2} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-muted">Biological age</span>
          <span className="block font-display text-[20px] leading-tight font-bold">{bio ? `${Math.round(bio.pheno_age)} years` : "How old is your body, really?"}</span>
          <span className="block text-[13px] text-muted">{bio ? `Real age ${Math.floor(bio.age_years)}. Tap to see what shapes it.` : "Find out from a simple blood test."}</span>
        </span>
        <Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-primary" />
      </Link>
      <section id="checkins" className="mt-8 scroll-mt-20" aria-labelledby="ci-h">
        <h2 id="ci-h" className="mb-1 text-[22px] font-bold">Check-ins</h2>
        <p className="mb-3 text-[14px] text-muted">A minute or two each, to see how you are doing over time.</p>
        <CheckinList items={checkins} />
      </section>
    </>
  );
}
