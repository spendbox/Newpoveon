/**
 * Builds summary videos from results, using only the pre-written lines in lines.ts.
 * Same results, same video. Your own summary says "you"; a family member's says "their".
 */
import { EXTENDED_MIN_AGE } from "../../config/site";
import type { ResultCard, Results } from "../scoring/results";
import { WHO_MAX_AGE } from "../scoring/who-cvd";
import { NUMBER_MAX, NUMBER_MIN, SUMMARY_LINES, numberKey, type SummaryKey } from "./lines";
import { clip, layout, type Clip, type Line, type Timeline } from "./timeline";

const say = (k: SummaryKey): Clip => clip("summary", k, SUMMARY_LINES[k]);
const num = (n: number): Clip => (n >= NUMBER_MIN && n <= NUMBER_MAX ? clip("summary", numberKey(n), String(n)) : { src: null, dur: 0.6 });
const text = (k: SummaryKey) => SUMMARY_LINES[k];
const one = (scene: string, k: SummaryKey): Line => ({ scene, text: text(k), clips: [say(k)] });

type Status = "good" | "check" | "act";
const rank = (s: Status) => (s === "act" ? 0 : s === "check" ? 1 : 2);

/** One thing the video talks about: a result, a family check, or a lab result. */
export type Item = { id: string; icon: string; topic: string; value: string; status: Status; key: SummaryKey };

export type SummaryPlan = {
  timeline: Timeline;
  who: "you" | "they";
  heart: { value: number; kind: "exact" | "below" | "above"; age: number } | null;
  /** No heart age, and why. */
  heartNote: "young" | "old" | null;
  good: number;
  look: number;
  /** "results" for a health check, "checks" for a family member. */
  counting: "results" | "checks";
  items: Item[];
  lab: { bio: number; age: number } | null;
  due: { title: string; urgent: boolean }[];
  dueCount: number | null;
  support: boolean;
  genotype: "SS" | "SC" | null;
};

/* ------------------------------------------------------------------ adult results */

/** Most important first, for choosing which results to talk about. */
const IMPORTANCE: ResultCard["id"][] = ["heart", "bp", "diabetes", "smoking", "mood", "anxiety", "wellbeing", "alcohol", "sleep", "kidney", "body", "activity"];
const RESULT_ICON: Record<ResultCard["id"], string> = {
  wellbeing: "sun", heart: "heart", bp: "gauge", diabetes: "drop", kidney: "flask", body: "scale",
  sleep: "moon", mood: "mind", anxiety: "cloud", alcohol: "glass", smoking: "smoke", activity: "walk",
};
const MIND = new Set<ResultCard["id"]>(["mood", "anxiety", "wellbeing"]);

/** Which "you" line describes a result that needs a look, or null if there's nothing to say. */
export function lineFor(c: Pick<ResultCard, "id" | "status" | "value">): SummaryKey | null {
  if (c.status === "good") return null;
  switch (c.id) {
    case "heart": return c.value === "Keep up reviews" ? "heart-history" : c.value === "Needs a BP reading" ? "heart-needbp" : c.status === "act" ? "heart-act" : "heart-check";
    case "bp": return c.status === "act" ? "bp-act" : "bp-check";
    case "diabetes": return c.value === "Diagnosed" ? "diabetes-diagnosed" : c.status === "act" ? "diabetes-act" : "diabetes-check";
    case "kidney": return c.value === "Kidney disease" ? "kidney-disease" : "kidney-check";
    case "body": return c.status === "act" ? "body-act" : "body-check";
    case "sleep": return /high/i.test(c.value) ? "sleep-act" : /medium/i.test(c.value) ? "sleep-apnoea-medium" : "sleep-check";
    case "mood": return c.status === "act" ? "mood-act" : "mood-check";
    case "anxiety": return c.status === "act" ? "anxiety-act" : "anxiety-check";
    case "wellbeing": return c.status === "act" ? "wellbeing-act" : "wellbeing-check";
    case "alcohol": return "alcohol-check";
    case "smoking": return "smoking-act";
    case "activity": return "activity-check";
  }
}

/** The same line, about someone else. Every "you" line has a "t-" twin. */
const theirs = (k: SummaryKey): SummaryKey => `t-${k}` as SummaryKey;

function resultItems(r: Results, who: "you" | "they"): Item[] {
  return (r.cards ?? [])
    .filter((c) => c.status !== "good" && !(r.selfHarmFlag && MIND.has(c.id)))
    .sort((a, b) => rank(a.status) - rank(b.status) || IMPORTANCE.indexOf(a.id) - IMPORTANCE.indexOf(b.id))
    .flatMap((c) => {
      const k = lineFor(c);
      return k ? [{ id: c.id, icon: RESULT_ICON[c.id], topic: c.topic, value: c.value, status: c.status, key: who === "you" ? k : theirs(k) }] : [];
    });
}

function heartLines(r: Results, who: "you" | "they"): { lines: Line[]; heart: SummaryPlan["heart"]; note: SummaryPlan["heartNote"] } {
  const k = (x: SummaryKey) => (who === "you" ? x : theirs(x));
  if (r.heart) {
    const ha = r.heart.heartAge;
    const lead = k(ha.kind === "below" ? "heart-under" : ha.kind === "above" ? "heart-over" : "heart-is");
    const diff = ha.value - r.age;
    const rel = k(ha.kind === "below" ? "heart-younger" : ha.kind === "above" ? "heart-older" : diff > 0 ? "heart-older" : diff < 0 ? "heart-younger" : "heart-same");
    return {
      heart: { value: ha.value, kind: ha.kind, age: r.age }, note: null,
      lines: [{ scene: "heart", text: `${text(lead)} ${ha.value}.`, clips: [say(lead), num(ha.value)] }, one("heart", rel)],
    };
  }
  // Only for your own summary: a family member's page already explains it.
  const hasHeartCard = (r.cards ?? []).some((c) => c.id === "heart");
  if (who === "you" && !hasHeartCard && r.age < EXTENDED_MIN_AGE) return { heart: null, note: "young", lines: [one("heartnote", "heart-young")] };
  if (who === "you" && !hasHeartCard && r.age > WHO_MAX_AGE) return { heart: null, note: "old", lines: [one("heartnote", "heart-old")] };
  return { heart: null, note: null, lines: [] };
}

function tallyLines(good: number, look: number, counting: "results" | "checks"): Line[] {
  if (look === 0) return [one("tally", counting === "results" ? "all-good" : "m-all-good")];
  const out: Line[] = [];
  if (good > 0) {
    const k: SummaryKey = counting === "results" ? (good === 1 ? "good-one" : "good-many") : good === 1 ? "m-good-one" : "m-good-many";
    out.push({ scene: "tally", text: `${good} ${text(k)}`, clips: [num(good), say(k)] });
  }
  if (look === 1) out.push(one("tally", good > 0 ? "look-one" : "look-only-one"));
  else out.push({ scene: "tally", text: `${good > 0 ? "And " : ""}${look} ${text("look-many")}`, clips: [...(good > 0 ? [say("look-and")] : []), num(look), say("look-many")] });
  return out;
}

const itemLines = (items: Item[], restKey: SummaryKey, total: number): Line[] => {
  const out = items.map((it) => one(`item-${it.id}`, it.key));
  if (total > items.length && items.length) out.push(one(`item-${items[items.length - 1].id}`, restKey));
  return out;
};

/* ------------------------------------------------------------------ lab results */

export type LabInput = { phenoAge: number; realAge: number; kidney: { status: Status } | null };

/** Biological age rounded, real age as people say it (last birthday). Screen and voice both use these. */
const labNumbers = (lab: LabInput) => ({ bio: Math.round(lab.phenoAge), age: Math.floor(lab.realAge) });

function labLines(lab: LabInput): Line[] {
  const { bio, age } = labNumbers(lab), diff = bio - age;
  const out: Line[] = [{ scene: "lab", text: `${text("lab-bio-is")} ${bio}.`, clips: [say("lab-bio-is"), num(bio)] }];
  if (diff === 0) out.push(one("lab", "lab-same"));
  else if (Math.abs(diff) === 1) out.push(one("lab", diff < 0 ? "lab-one-younger" : "lab-one-older"));
  else { const k: SummaryKey = diff < 0 ? "lab-younger" : "lab-older"; out.push({ scene: "lab", text: `That's ${Math.abs(diff)} ${text(k)}`, clips: [say("lab-that"), num(Math.abs(diff)), say(k)] }); }
  if (lab.kidney) out.push(one("lab", `lab-kidney-${lab.kidney.status}` as SummaryKey));
  return out;
}

/* ------------------------------------------------------------------ your own summary */

export function buildSummary(r: Results, opts: { lab?: LabInput | null } = {}): SummaryPlan {
  const lines: Line[] = [one("intro", "intro")];
  const h = heartLines(r, "you");
  lines.push(...h.lines);

  const good = (r.cards ?? []).filter((c) => c.status === "good").length;
  const look = (r.cards ?? []).length - good;
  lines.push(...tallyLines(good, look, "results"));

  // Up to three results that need a look, most important first. If someone may be at risk,
  // mood results are replaced by a gentle pointer to the support on the page.
  const all = resultItems(r, "you");
  const items = all.slice(0, 3);
  lines.push(...itemLines(items, "rest-below", all.length));
  if (r.selfHarmFlag) lines.push(one("support", "support"));

  if (opts.lab) lines.push(...labLines(opts.lab));

  const open = (r.reminders ?? []).filter((x) => !x.done).sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent));
  if (open.length === 0) lines.push(one("due", "due-none"));
  else if (open.length === 1) lines.push(one("due", "due-one"));
  else lines.push({ scene: "due", text: `${text("due-many-a")} ${open.length} ${text("due-many-b")}`, clips: [say("due-many-a"), num(open.length), say("due-many-b")] });
  if (open.some((x) => x.urgent)) lines.push(one("due", "due-urgent"));

  lines.push(one("plan", "plan"), one("outro", "outro"));
  return {
    timeline: layout(lines, { tail: 2.2 }), who: "you", heart: h.heart, heartNote: h.note,
    good, look, counting: "results", items, support: r.selfHarmFlag, genotype: null,
    lab: opts.lab ? labNumbers(opts.lab) : null,
    due: open.slice(0, 3).map((x) => ({ title: x.title, urgent: !!x.urgent })), dueCount: open.length,
  };
}

/* ------------------------------------------------------------------ a family member's summary */

/** The latest result of each of a family member's checks (any can be missing). */
export type MemberInput = {
  genotype?: string | null;
  adult?: Results | null;
  elder?: { id: "frail" | "falls" | "meds" | "senses"; title: string; status: Status; value: string }[] | null;
  growth?: { status: Status; label?: string } | null;
  vaccines?: { status: Status } | null;
  milestones?: { status: Status; label?: string } | null;
  psc?: { status: Status } | null;
  habits?: { status: Status; summary?: string } | null;
};

const ELDER_ICON = { frail: "trophy", falls: "walk", meds: "pill", senses: "eye" } as const;
const CHILD: { k: "growth" | "vaccines" | "milestones" | "psc" | "habits"; icon: string; topic: string }[] = [
  { k: "growth", icon: "ruler", topic: "Growth" },
  { k: "vaccines", icon: "shield", topic: "Vaccines" },
  { k: "milestones", icon: "target", topic: "Milestones" },
  { k: "psc", icon: "mind", topic: "Feelings and behaviour" },
  { k: "habits", icon: "sun", topic: "Everyday habits" },
];
const CHILD_VALUE: Record<Status, string> = { good: "On track", check: "Worth checking", act: "Act on this" };

export function buildMemberSummary(m: MemberInput): SummaryPlan {
  const lines: Line[] = [one("intro", "m-intro")];
  const statuses: Status[] = [];
  const items: Item[] = [];
  let heart: SummaryPlan["heart"] = null;

  // Grown-ups: the health check, then the "staying strong" checks for older parents.
  if (m.adult) {
    const h = heartLines(m.adult, "they");
    heart = h.heart;
    lines.push(...h.lines);
    (m.adult.cards ?? []).forEach((c) => statuses.push(c.status));
    items.push(...resultItems(m.adult, "they"));
  }
  for (const p of m.elder ?? []) {
    statuses.push(p.status);
    if (p.status !== "good") {
      const key = `e-${p.id}-${p.id === "meds" || p.id === "senses" ? "check" : p.status}` as SummaryKey;
      items.push({ id: `elder-${p.id}`, icon: ELDER_ICON[p.id], topic: p.title, value: p.value, status: p.status, key });
    }
  }
  // Children: each check, good news included (there are few, and parents like to hear it).
  const childGood: Item[] = [];
  for (const c of CHILD) {
    const r = m[c.k];
    if (!r) continue;
    statuses.push(r.status);
    const status: Status = c.k === "psc" || c.k === "habits" ? (r.status === "good" ? "good" : "check") : r.status;
    const value = c.k === "milestones" && r.status === "act" ? "Lost skills" : c.k === "growth" && "label" in r && r.label ? r.label : CHILD_VALUE[status];
    const it: Item = { id: `child-${c.k}`, icon: c.icon, topic: c.topic, value, status, key: `c-${c.k}-${status}` as SummaryKey };
    (status === "good" ? childGood : items).push(it);
  }

  const good = statuses.filter((s) => s === "good").length;
  const look = statuses.length - good;
  // A grown-up's summary counts results; a child's counts checks.
  const counting: SummaryPlan["counting"] = m.adult ? "results" : "checks";
  lines.push(...tallyLines(good, look, counting));

  items.sort((a, b) => rank(a.status) - rank(b.status));
  const shown = items.slice(0, 3);
  lines.push(...itemLines(shown, "m-rest", items.length));
  // Good news for children, while there's room.
  const goodShown = childGood.slice(0, Math.max(0, 4 - shown.length));
  goodShown.forEach((it) => lines.push(one(`item-${it.id}`, it.key)));
  if (m.adult?.selfHarmFlag) lines.push(one("support", "t-support"));

  const genotype = m.genotype === "SS" || m.genotype === "SC" ? m.genotype : null;
  if (genotype) lines.push(one("genotype", genotype === "SS" ? "c-geno-ss" : "c-geno-sc"));

  lines.push(one("plan", "m-plan"), one("outro", "outro"));
  return {
    timeline: layout(lines, { tail: 2.2 }), who: "they", heart, heartNote: null,
    good, look, counting, items: [...shown, ...goodShown], lab: null,
    due: [], dueCount: null, support: !!m.adult?.selfHarmFlag, genotype,
  };
}
