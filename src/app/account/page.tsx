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
import { bodyNumbers, validDob } from "@/lib/numbers";
import { bioAgeOffer, myBioAges, myMemberCode } from "@/lib/bioage/server";
import { FocusSection, NoChecksYet, PageHead } from "./panels";
import { HomeBoxes, type Box } from "./home-boxes";
import { PERSONALITIES } from "@/lib/personality";
import { displayValue } from "@/lib/scoring/results";
import { myPersonality } from "./personality/data";
import { KIND_LOOK } from "@/components/daily-card";
import { cardsFor } from "@/lib/cards/view";
import { loadPrefs } from "@/lib/rules-server";
import { respectKeeps, whyLabel } from "@/lib/rules";
import { liveLibrary } from "@/lib/cards/overrides";
import { lagosDay } from "@/lib/plan/engine";
import type { Answers } from "@/lib/questions";
import { profileFrom } from "@/lib/cards/pick";
import { checkinStatus } from "@/lib/checkins";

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
  const active = !!loaded && isActive(loaded.plan);
  const [bio, code, offer, persona, perk] = await Promise.all([
    myBioAges(), myMemberCode(user.id), bioAgeOffer(user.id).catch(() => ({ price: 125000, member: null })), myPersonality(history),
    active ? null : loadPlanSettings().then((x) => discountLabel(x.discount)).catch(() => null),
  ]);
  const latest = history[0];
  const fmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: site.timeZone });
  const today = lagosDay();
  const answers = (latest?.answers ?? {}) as Answers;
  const dob = typeof answers.dob === "string" && validDob(answers.dob, today) ? answers.dob : null;
  const numbersBox: Box = {
    href: dob ? `/numbers?d=${dob}` : "/numbers", icon: "heart", label: "Your body in numbers", look: "dark", wide: true,
    value: dob ? `${bodyNumbers({ dob }, today).beatsText} heartbeats` : "How many heartbeats?",
    note: "Breaths, sleep, steps and more. Get a card to share.",
  };

  if (!latest) {
    return (
      <>
        <PageHead eyebrow="Your health dashboard" title="Hello" />
        <div className="mb-6"><HomeBoxes boxes={[numbersBox]} /></div>
        <NoChecksYet />
      </>
    );
  }

  const r = latest.results;
  const status = (id: string) => r.cards.find((c) => c.id === id);
  const prefs = await loadPrefs(user.id);
  const todayCard = cardsFor(answers, r, user.id, today, respectKeeps(await liveLibrary(), prefs?.keep)).today[0];
  const due = checkinStatus(history, profileFrom(answers, r)).filter((x) => x.due).length;
  const attention = r.cards.filter((c) => c.status !== "good").length;
  const checkupsDue = r.reminders.filter((x) => !x.done).length;
  const until = active && loaded?.plan.paid_until ? fmt.format(new Date(`${loaded.plan.paid_until}T12:00:00Z`)) : null;
  const heart = status("heart"), bp = status("bp");

  const boxes: Box[] = [
    numbersBox,
    todayCard
      ? { href: "/account/plan", icon: KIND_LOOK[todayCard.kind].icon, label: "Your 3 cards for today", value: todayCard.title, look: todayCard.kind, wide: true, note: active ? "Tap to see all three" : "Your first card is free" }
      : { href: "/account/plan", icon: "target", label: "Your daily cards", value: "Picked from your check", wide: true },
    { href: "/learn/heart", icon: "heart", label: "Heart age", tone: heart?.status,
      value: r.heart ? `${r.heart.heartAge.kind === "below" ? "Under " : r.heart.heartAge.kind === "above" ? "Over " : ""}${r.heart.heartAge.value}` : r.age < EXTENDED_MIN_AGE ? `From ${EXTENDED_MIN_AGE}` : heart?.value ?? "Not yet",
      note: r.heart ? `You're ${Math.floor(r.age)}` : undefined },
    { href: "/account/progress", icon: "sun", label: "Wellbeing", tone: status("wellbeing")?.status,
      value: r.wellbeing ? `${r.wellbeing.score}/100` : "Add it", note: r.wellbeing ? "Last 2 weeks" : "1 minute" },
    { href: "/account/checkin", icon: "calendar", label: "Check-ins", value: due ? `${due} due` : "All done", look: due ? "sun" : undefined, note: due ? "A minute or two each" : "We'll remind you" },
    active
      ? { href: "/account/plan", icon: "target", label: "My plan", value: "Active", note: `Until ${until}` }
      : { href: "/account/retake", icon: "target", label: "My plan", value: "Renew", look: "sun", note: perk ? `Cards, check-ins and ${perk}` : "Cards, check-ins and perks" },
    { href: "/learn/bp", icon: "gauge", label: "Blood pressure", tone: bp?.status, value: bp ? displayValue(bp) : "Not yet" },
    { href: "/account/bio-age", icon: "dna", label: "Biological age", value: bio[0] ? `${Math.round(bio[0].pheno_age)}` : "Not tested", note: bio[0] ? `Real age ${Math.floor(bio[0].age_years)}` : "Home blood test" },
    { href: "/account/results", icon: "clipboard", label: "All results", value: attention ? `${attention} to look at` : "All good", note: `Checked ${fmt.format(new Date(latest.created_at))}` },
    { href: "/account/progress", icon: "chart", label: "Progress", value: `${history.length} check${history.length === 1 ? "" : "s"}`, note: "Your trends over time" },
    { href: "/account/checkups", icon: "shield", label: "Check-ups", value: checkupsDue ? `${checkupsDue} due` : "Up to date" },
    persona
      ? { href: "/account/personality", icon: "share", label: "My personality", value: PERSONALITIES[persona].name.replace(/^The /, "") }
      : { href: "/doctor", icon: "chat", label: "Get help", value: "Ask our team" },
  ];
  // Fill the last row on computers (four across) with useful doorways.
  const extras: Box[] = [
    { href: "/home-tests", icon: "flask", label: "Lab tests", value: "At home", note: "We come to you" },
    { href: "/medication", icon: "box", label: "Medicines", value: "Delivered", note: "Even hard-to-find ones" },
    { href: "/doctor", icon: "chat", label: "Get help", value: "Ask our team" },
  ].filter((x) => !boxes.some((b) => b.href === x.href)) as Box[];
  const small = boxes.filter((b) => !b.wide).length;
  boxes.push(...extras.slice(0, (4 - (small % 4)) % 4));

  return (
    <>
      <PageHead eyebrow="Your health dashboard" title="Hello again" sub={<>Last check {fmt.format(new Date(latest.created_at))}{whyLabel(prefs) && <><br /><span className="font-semibold text-ink">You&apos;re doing this to: {whyLabel(prefs)}</span></>}</>} />
      <HomeBoxes boxes={boxes} />
      <div className="mt-10"><FocusSection results={r} /></div>
      {!bio[0] && (
        <div className="-mx-1 mt-10">
          <BioAgePromo state={{ kind: "member", code }} price={offer.price} memberPrice={offer.member} />
        </div>
      )}
      {code && <div className="mt-8"><MemberId code={code} compact /></div>}
    </>
  );
}
