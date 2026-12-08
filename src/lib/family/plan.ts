/**
 * A plan for each family member: a short list of things to do this week, worked out from their
 * latest saved checks. Grown-ups get heart, sugar and lifestyle steps; parents 60+ also get strength,
 * falls, medicines and senses; children get vaccines, growth, milestones and habits.
 * Pure: the same inputs always give the same plan.
 */
import type { IconName } from "@/components/icons";
import type { Results } from "@/lib/scoring/results";
import type { ElderPart } from "./elder";
import { ageInMonths, toolsFor, TOOLS, type EntryKind, type Member } from "./members";
import { vaccineStatus, vaccineSummary } from "./vaccines";

export type Tone = "act" | "check" | "good";
export interface PlanItem { id: string; title: string; detail: string; icon: IconName; tone: Tone; href?: string }
export type LatestEntries = Partial<Record<EntryKind, { data: Record<string, unknown>; result: Record<string, unknown> | null; created_at: string }>>;

const ORDER: Record<Tone, number> = { act: 0, check: 1, good: 2 };
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a.slice(0, 10)}T12:00:00Z`)) / 86_400_000);
const addMonths = (iso: string, n: number) => { const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
const nice = (iso: string) => new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** Up to `max` items, most urgent first. */
export function familyPlan(m: Member, latest: LatestEntries, today: string, max = 6): PlanItem[] {
  const n = m.name;
  const base = `/account/family/${m.id}`;
  const tools = toolsFor(m, new Date(`${today}T12:00:00`));
  const out: PlanItem[] = [];
  const add = (x: PlanItem) => { if (!out.some((o) => o.id === x.id)) out.push(x); };

  if (!tools.some((k) => latest[k])) {
    const minutes = tools.reduce((s, k) => s + TOOLS[k].minutes, 0);
    return [{
      id: "start", tone: "check", icon: "clipboard", href: tools.length > 1 ? `${base}/check` : `${base}/${tools[0]}`,
      title: `Do ${n}'s first check`, detail: `About ${minutes} minutes. ${n}'s plan is built from the answers.`,
    }];
  }

  /* ---------------- Grown-ups ---------------- */
  const adult = latest.adult;
  if (adult?.result) {
    const r = adult.result as unknown as Results;
    const a = adult.data;
    for (const c of r.cards ?? []) {
      if (c.status === "good") continue;
      const tone: Tone = c.status === "act" ? "act" : "check";
      const step = ADULT_STEPS[c.id]?.(n);
      if (step) add({ id: `adult-${c.id}`, tone, ...step });
    }
    if (a.told_high_bp === "yes" || a.diabetes_dx === "yes")
      add({ id: "meds-supply", tone: "check", icon: "pill", href: "/medication", title: `Check ${n} has a month of medicine`, detail: "Running out is one of the most common reasons blood pressure or sugar goes up." });
    for (const rem of (r.reminders ?? []).filter((x) => !x.done).slice(0, 2))
      add({ id: `rem-${rem.id}`, tone: "check", icon: "shield", href: rem.href ?? "/home-tests", title: rem.title, detail: rem.detail });
    const next = addMonths(adult.created_at, 6);
    add(next <= today
      ? { id: "adult-again", tone: "check", icon: "calendar", href: tools.length > 1 ? `${base}/check` : `${base}/adult`, title: `Time for ${n}'s 6-month check`, detail: "See what has changed since last time." }
      : { id: "adult-again", tone: "good", icon: "calendar", href: `${base}/adult`, title: `Next health check by ${nice(next)}`, detail: "Every 6 months is enough to see changes." });
  }

  /* ---------------- 60 and over ---------------- */
  const elder = latest.elder;
  if (elder?.result) {
    const parts = (elder.result.parts ?? []) as ElderPart[];
    const p = (id: ElderPart["id"]) => parts.find((x) => x.id === id);
    const frail = p("frail"), falls = p("falls"), meds = p("meds");
    if (frail && frail.status !== "good")
      add({ id: "sit-stand", tone: frail.status, icon: "walk", title: "Sit-to-stand, 10 times, twice a day", detail: `From a firm chair, arms crossed. And protein at every meal for ${n}: beans, eggs, fish or meat.` });
    if (frail?.status === "act")
      add({ id: "frail-doctor", tone: "act", icon: "stethoscope", href: "/doctor", title: `Book a check-up for ${n}'s strength`, detail: "Frailty can often be slowed or improved when caught early." });
    if (falls && falls.status !== "good")
      add({ id: "home-safe", tone: falls.status, icon: "home", title: "Make the home safer from falls", detail: "Clear the floors, fix loose mats, and light the way to the toilet at night." });
    if (falls?.status === "act")
      add({ id: "falls-doctor", tone: "act", icon: "stethoscope", href: "/doctor", title: "Ask a doctor about balance", detail: "A check of feet, eyes, blood pressure and medicines." });
    if (meds?.status === "check")
      add({ id: "med-review", tone: "check", icon: "pill", href: "/medication", title: "Medicine review with a pharmacist", detail: `Bring every medicine ${n} takes, herbal ones too.` });
    if (elder.data.seeing === true) add({ id: "eyes", tone: "check", icon: "eye", title: `Book an eye check for ${n}`, detail: "Cataract and glaucoma are common after 60, and treatable." });
    if (elder.data.hearing === true) add({ id: "ears", tone: "check", icon: "mic", title: `Book a hearing test for ${n}`, detail: "Hearing aids keep people connected, and may protect memory." });
    if (parts.every((x) => x.status === "good"))
      add({ id: "walk-daily", tone: "good", icon: "walk", title: "A 20-minute walk every day", detail: `It's the best way for ${n} to stay strong and steady.` });
  }

  /* ---------------- Children ---------------- */
  const months = ageInMonths(m.dob, new Date(`${today}T12:00:00`));
  if (tools.includes("vaccines")) {
    const given = (latest.vaccines?.data.given as string[] | undefined) ?? null;
    if (!given) add({ id: "vax-card", tone: "check", icon: "shield", href: `${base}/vaccines`, title: `Tick off ${n}'s vaccine card`, detail: "Then you'll see what's due next, and when." });
    else {
      const s = vaccineSummary(vaccineStatus(m.dob, m.sex, given, today));
      if (s.status === "act") add({ id: "vax", tone: "act", icon: "shield", href: `${base}/vaccines`, title: `Catch-up vaccines for ${n}`, detail: s.text });
      else if (s.status === "check") add({ id: "vax", tone: "check", icon: "shield", href: `${base}/vaccines`, title: "Vaccines due now", detail: s.text });
      else if (s.next) add({ id: "vax", tone: "good", icon: "shield", href: `${base}/vaccines`, title: `Next vaccines: ${s.next.visit.label}`, detail: `Due ${nice(s.next.dueDate)}. Free at government health centres.` });
    }
  }
  if (tools.includes("growth")) {
    const g = latest.growth;
    const every = months < 24 ? 31 : 92;
    const date = (g?.data.date as string | undefined) ?? g?.created_at;
    if (g?.result && g.result.status !== "good")
      add({ id: "growth-show", tone: g.result.status === "act" ? "act" : "check", icon: "ruler", href: `${base}/growth`, title: `Show ${n}'s growth chart to a health worker`, detail: "One reading can be off, so ask them to look at the line over time." });
    if (!date || daysBetween(date, today) >= every)
      add({ id: "growth-measure", tone: "check", icon: "scale", href: `${base}/growth`, title: `Weigh and measure ${n}`, detail: months < 24 ? "Every month until age 2. The clinic card's numbers work well." : "Every 3 months. The clinic card's numbers work well." });
  }
  const ms = latest.milestones?.result;
  if (ms?.lostSkills) add({ id: "ms-lost", tone: "act", icon: "stethoscope", href: "/doctor", title: "See a doctor about lost skills soon", detail: "Losing skills a child once had shouldn't wait." });
  else if (Array.isArray(ms?.notYet) && ms.notYet.length)
    add({ id: "ms-talk", tone: "check", icon: "target", href: `${base}/milestones`, title: "Talk to the doctor at the next visit", detail: `About: ${(ms.notYet as string[]).slice(0, 2).join("; ").toLowerCase()}${ms.notYet.length > 2 ? ", and more" : ""}.` });
  if (tools.includes("milestones"))
    add({ id: "play", tone: "good", icon: "chat", title: "Play, talk and read together every day", detail: `Name what you see, sing, and let ${n} try things on their own.` });
  if (latest.psc?.result?.status === "check")
    add({ id: "psc", tone: "check", icon: "mind", title: `Talk to someone about ${n}'s feelings`, detail: "A doctor, nurse or school counsellor. Take the results with you." });
  for (const [i, tip] of ((latest.habits?.result?.tips as string[] | undefined) ?? []).slice(0, 3).entries()) {
    const cut = tip.indexOf(". ");
    add({ id: `habit-${i}`, tone: "check", icon: "moon", title: cut > 0 ? tip.slice(0, cut) : tip, detail: cut > 0 ? tip.slice(cut + 2) : "" });
  }

  /* ---------------- Everyone ---------------- */
  if (!m.genotype || m.genotype === "unknown")
    add({ id: "genotype", tone: "good", icon: "dna", href: "/home-tests", title: `Find out ${n}'s genotype`, detail: "A simple blood test. Add it to their details once you know." });

  return out.sort((x, y) => ORDER[x.tone] - ORDER[y.tone]).slice(0, max);
}

/** The week a plan is ticked for: the Monday it starts on. */
export function weekOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const ADULT_STEPS: Partial<Record<Results["cards"][number]["id"], (n: string) => Omit<PlanItem, "id" | "tone">>> = {
  heart: (n) => ({ icon: "heart", href: "/home-tests", title: `Book a heart check for ${n}`, detail: "Blood pressure, cholesterol and sugar, so a doctor can look at the whole picture." }),
  bp: (n) => ({ icon: "gauge", title: `Check ${n}'s blood pressure this week`, detail: "Most pharmacies do it in two minutes. Write the numbers down." }),
  diabetes: (n) => ({ icon: "drop", href: "/home-tests", title: `Book a blood sugar test for ${n}`, detail: "A fasting sugar or HbA1c test. We can come to the house." }),
  kidney: (n) => ({ icon: "flask", href: "/home-tests", title: `Ask for a kidney test for ${n}`, detail: "Creatinine (eGFR) and a urine protein test." }),
  body: (n) => ({ icon: "walk", title: "Walk together 3 times this week", detail: `20 to 30 minutes at ${n}'s pace. Swap one fried meal for beans, fish or vegetables.` }),
  activity: (n) => ({ icon: "run", title: "Move more together", detail: `Aim for 30 minutes of walking on 5 days. Ask ${n} to come along.` }),
  sleep: (n) => ({ icon: "moon", title: `Talk with ${n} about sleep`, detail: "Loud snoring and tiredness in the day can be sleep apnoea. A doctor can check." }),
  alcohol: (n) => ({ icon: "glass", title: "A few alcohol-free days", detail: `Agree with ${n} which days this week are alcohol-free.` }),
  smoking: (n) => ({ icon: "smoke", title: `Help ${n} plan to quit smoking`, detail: "Pick a quit date together. A pharmacist can help with nicotine replacement." }),
};
