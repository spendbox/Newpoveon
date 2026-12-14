/**
 * "My family": the people someone looks after. Pure helpers shared by the browser and the server.
 */

export const RELATIONS = ["mother", "father", "child", "spouse", "grandparent", "sibling", "other"] as const;
export type Relation = (typeof RELATIONS)[number];
export const RELATION_LABEL: Record<Relation, string> = {
  mother: "Mom", father: "Dad", child: "Child", spouse: "Husband or wife", grandparent: "Grandparent", sibling: "Brother or sister", other: "Someone else",
};

export const GENOTYPES = ["AA", "AS", "AC", "SS", "SC", "unknown"] as const;
export type Genotype = (typeof GENOTYPES)[number];

export type Sex = "male" | "female";

export interface Member {
  id: string;
  name: string;
  relation: Relation;
  dob: string; // YYYY-MM-DD
  sex: Sex;
  genotype: Genotype | null;
  /** Last day checks can be run for them (YYYY-MM-DD). Null until first paid. */
  paid_until?: string | null;
  created_at?: string;
}

/** Checks can be run while their month is paid. What's saved can always be viewed. */
/** Checks and results for people you look after are free now, so everyone counts as active. */
export const memberActive = (m: Pick<Member, "paid_until">, today: string) => (void m, void today, true);

/** Paying again adds a month on top of any time left, so nobody loses days by renewing early. */
export function extendPaidUntil(current: string | null | undefined, today: string, months = 1): string {
  const from = current && current >= today ? current : today;
  const d = new Date(`${from}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

export const ENTRY_KINDS = ["adult", "elder", "growth", "vaccines", "milestones", "psc", "habits"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];
export type EntryMode = "together" | "link" | "proxy";

/** Whole months between a date of birth and a day (both YYYY-MM-DD or Date). */
export function ageInMonths(dob: string, today: Date = new Date()): number {
  const [y, m, d] = dob.split("-").map(Number);
  let months = (today.getFullYear() - y) * 12 + (today.getMonth() + 1 - m);
  if (today.getDate() < d) months -= 1;
  return Math.max(0, months);
}

/** Age in months with a fraction, for growth charts. */
export function exactAgeInMonths(dob: string, on: Date = new Date()): number {
  const [y, m, d] = dob.split("-").map(Number);
  const days = (Date.UTC(on.getFullYear(), on.getMonth(), on.getDate()) - Date.UTC(y, m - 1, d)) / 86_400_000;
  return Math.max(0, days / 30.4375);
}

export function ageText(dob: string, today: Date = new Date()): string {
  const m = ageInMonths(dob, today);
  if (m < 1) {
    const [y, mo, d] = dob.split("-").map(Number);
    const days = Math.max(0, Math.round((today.getTime() - new Date(y, mo - 1, d).getTime()) / 86_400_000));
    const weeks = Math.floor(days / 7);
    return weeks >= 1 ? `${weeks} week${weeks > 1 ? "s" : ""} old` : `${days} day${days === 1 ? "" : "s"} old`;
  }
  if (m < 24) return `${m} month${m > 1 ? "s" : ""} old`;
  const y = Math.floor(m / 12);
  return `${y} years old`;
}

export const isChild = (dob: string, today?: Date) => ageInMonths(dob, today) < 18 * 12;

/** A tool someone can use for a family member, shown on their page when their age fits. */
export interface Tool {
  kind: EntryKind;
  title: string;
  blurb: string;
  minutes: number;
  icon: "clipboard" | "walk" | "ruler" | "shield" | "target" | "mind" | "moon";
}

export const TOOLS: Record<EntryKind, Tool> = {
  adult: { kind: "adult", title: "Health check", blurb: "Heart, blood pressure, blood sugar, kidneys, weight, sleep and more.", minutes: 6, icon: "clipboard" },
  elder: { kind: "elder", title: "Staying strong and steady", blurb: "Frailty, risk of falls, medicines, eyes and ears.", minutes: 3, icon: "walk" },
  growth: { kind: "growth", title: "Growth chart", blurb: "Weight and height on the WHO growth charts.", minutes: 1, icon: "ruler" },
  vaccines: { kind: "vaccines", title: "Vaccines", blurb: "The Nigerian childhood schedule, with what's due next.", minutes: 2, icon: "shield" },
  milestones: { kind: "milestones", title: "Milestones", blurb: "What most children do by this age: playing, talking, moving.", minutes: 3, icon: "target" },
  psc: { kind: "psc", title: "Feelings and behaviour", blurb: "17 short questions (PSC-17) about attention, mood and behaviour.", minutes: 3, icon: "mind" },
  habits: { kind: "habits", title: "Healthy habits", blurb: "Sleep, screens, teeth, nets, deworming and more.", minutes: 2, icon: "moon" },
};

/** Which tools fit someone of this age and sex. */
export function toolsFor(m: Pick<Member, "dob" | "sex">, today: Date = new Date()): EntryKind[] {
  const months = ageInMonths(m.dob, today);
  const years = months / 12;
  if (years >= 18) return years >= 60 ? ["adult", "elder"] : ["adult"];
  const out: EntryKind[] = [];
  out.push("growth");
  if (years < 15) out.push("vaccines");
  if (months >= 2 && months < 66) out.push("milestones");
  if (years >= 4 && years < 17) out.push("psc");
  if (months >= 4) out.push("habits");
  return out;
}

/** Server-side clean-up of a member sent from the browser. Returns null when something's wrong. */
export function cleanMember(input: unknown, today: Date = new Date()): Omit<Member, "id"> | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const name = typeof r.name === "string" ? r.name.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  const relation = RELATIONS.includes(r.relation as Relation) ? (r.relation as Relation) : null;
  const sex = r.sex === "male" || r.sex === "female" ? r.sex : null;
  const genotype = GENOTYPES.includes(r.genotype as Genotype) ? (r.genotype as Genotype) : null;
  const dob = typeof r.dob === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.dob) ? r.dob : null;
  if (!name || !relation || !sex || !dob) return null;
  const [y, m, d] = dob.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  if (date > today || y < today.getFullYear() - 110) return null;
  return { name, relation, sex, dob, genotype };
}

/** The consent the account holder ticks when adding someone. Stored word for word. */
export function consentText(name: string, child: boolean): string {
  return child
    ? `I am ${name}'s parent or guardian, and I will use this to look after their health.`
    : `${name} knows I'm adding them and agrees that I can keep their health answers here.`;
}

/** "Mom", "Dad", or their name, for friendly headings. */
export function firstName(m: Pick<Member, "name">): string {
  return m.name.split(" ")[0];
}
