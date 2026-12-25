export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { features, site } from "@/config/site";
import { Logo, Notice } from "@/components/ui";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "./data";
import { loadPlanSettings } from "@/lib/plan/settings";
import { lagosDay } from "@/lib/plan/engine";
import type { Results } from "@/lib/scoring/results";
import { latestByKind, listMembers } from "@/lib/family/server";
import { ageText, memberActive, RELATION_LABEL, toolsFor } from "@/lib/family/members";
import { familyPlan } from "@/lib/family/plan";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Avatar } from "./people-switcher";
import { MemberOverview } from "./family/member-overview";
import { ToolsForYou } from "./tools-for-you";
import { Greeting, HealthRing, StartCheckTile } from "./home-panels";
import { loadPeople } from "@/lib/tools/people-server";
import { myFamilies, familyView } from "@/lib/families/server";
import { myDoctorCount } from "@/lib/doctors/server";
import { getAvatar } from "@/lib/profile/avatar";
import { PoveCallCard } from "./pove-call-card";
import { FamilySwitcher, type HomeFamily } from "./families-home";
import { loadWeek } from "@/lib/checklist-server";
import type { FamilyIn } from "@/lib/checklist";
import { WeekChecklist } from "./week-checklist";
import { EverydayCards } from "./everyday-cards";
import { MedPlansCard } from "./med-plans-card";
import { BrainCard } from "./brain-card";
import { latestScores } from "@/lib/brain/server";
import { listPlans, loadMemberHealth } from "@/lib/meds/server";
import { HealthDetailsLink } from "./family/health-link";
import { after } from "next/server";
import { closeStaleCalls } from "@/lib/pove-call/server";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  if (!supabaseConfigured()) {
    return (
      <main className="mx-auto w-full max-w-[430px] px-6 pt-7">
        <Logo />
        <h1 className="mt-6 text-[28.5px]">My account</h1>
        <div className="mt-4"><Notice tone="warn">Accounts aren&apos;t switched on yet.</Notice></div>
      </main>
    );
  }
  const { p } = await searchParams;
  const { user, history } = await getAccount();
  const [settings, family] = await Promise.all([
    loadPlanSettings().catch(() => null), listMembers(user.id).catch(() => []),
  ]);
  // What tools know about each person, for the family member view.
  // A Pove call left open (the screen went off) is finished in the background, so its plan gets written.
  after(() => closeStaleCalls(user.id).then(() => undefined, () => undefined));
  const toolPeople = await loadPeople(user.id).catch(() => []);
  const toolPerson = (id: string) => toolPeople.find((x) => x.id === id);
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
  const switcher = <FamilySwitcher families={homeFamilies} loose={people.filter(({ member }) => !placed.has(member.id)).map(({ member, flag }) => ({ member, flag }))} selected={chosen?.member.id ?? null} flags={flags} meArt={meArt} doctors={doctorCount} />;

  // A loved one is selected: the whole dashboard is about them.
  if (chosen) {
    const m = chosen.member;
    const health = await loadMemberHealth(user.id, m.id);
    return (
      <>
        {switcher}
        <header className="mb-6 flex items-center gap-4">
          <Avatar id={m.id} name={m.name} size={64} />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">{RELATION_LABEL[m.relation]} · {ageText(m.dob)}</p>
            <h1 className="mt-0.5 truncate text-[28.5px] leading-[1.05] font-bold md:text-4xl">{m.name}</h1>
            <p className="mt-1 text-sm text-muted">{!features.free && chosen.paid && m.paid_until ? `Active until ${fmt.format(new Date(`${m.paid_until}T12:00:00Z`))}` : chosen.started ? "Checks done" : "Not started yet"}</p>
          </div>
          <Link href={`/account/family/${m.id}`} className="hidden min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong px-4 text-sm font-semibold whitespace-nowrap hover:bg-surface sm:inline-flex"><Icon name="edit" size={15} strokeWidth={2.2} /> Details</Link>
        </header>
        <MemberOverview member={m} latest={chosen.latest} paid={chosen.paid} price={familyPrice} today={today} />
        <HealthDetailsLink memberId={m.id} name={m.name.split(" ")[0]} h={health} className="mt-6" />
        <ToolsForYou person={toolPerson(m.id)} className="mt-10" />
        <Link href={`/account/family/${m.id}`} className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink sm:hidden"><Icon name="edit" size={15} strokeWidth={2.2} /> Change {m.name}&apos;s details</Link>
      </>
    );
  }

  // Family to-dos go in "This week" on the checklist: the most useful thing for each person.
  const familyItems: FamilyIn[] = people.flatMap(({ member: m, started, paid, plan }): FamilyIn[] => {
    const href = `/account?p=${m.id}`;
    if (!started) return [{ key: `${m.id}:start`, title: `Start ${m.name}'s check`, note: "Free to fill in", href, person: m.name }];
    if (!paid && m.paid_until) return [{ key: `${m.id}:renew`, title: `Renew ${m.name}'s month`, note: "Checks and plan are paused", href, person: m.name }];
    const top = plan.find((x) => x.tone === "act") ?? plan.find((x) => x.tone === "check");
    return top ? [{ key: `${m.id}:${top.id}`, title: top.title, note: top.detail, href: top.href ?? href, person: m.name }] : [];
  });
  const [{ week, everyday }, medPlans, brain] = await Promise.all([
    loadWeek(user.id, { history: history as unknown as Parameters<typeof loadWeek>[1]["history"], family: familyItems }),
    listPlans(user.id, 12).catch(() => []),
    latestScores(user.id).catch(() => []),
  ]);
  const now = new Date(`${today}T12:00:00Z`).getTime();
  const latestResults = latest?.results as Results | undefined;

  // Home: talk to Pove, your health at a glance, your everyday cards, and one checklist for the
  // week. On a phone it's one column; on a wide screen the checklist sits on the right.
  return (
    <>
      <Greeting sub={!latest && family.length ? "Tap a person to see their plan" : undefined} />
      {switcher}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-4">
        <div className="min-w-0">
          <PoveCallCard />
          <div className="mt-3 grid grid-cols-2 gap-3">
            {latestResults?.cards?.length ? <HealthRing cards={latestResults.cards} /> : <StartCheckTile />}
            <BrainCard scores={brain} />
          </div>
          {medPlans.length > 0 && <div className="mt-3"><MedPlansCard plans={medPlans} now={now} /></div>}
          <EverydayCards cards={everyday} />
        </div>
        <div className="mt-3 min-w-0 lg:sticky lg:top-6 lg:mt-0"><WeekChecklist week={week} /></div>
      </div>
    </>
  );
}
