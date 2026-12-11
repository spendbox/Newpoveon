/**
 * The people a tool can be used for ("me", or someone in "My family") and the numbers about them
 * that every tool can reuse, so nobody types their age or blood pressure twice.
 *
 * Facts come from three places, newest wins: the person's last Poveon check, their family record,
 * and what they typed into a tool (saved as the "_facts" tool).
 */
import type { Answers, BpValue } from "@/lib/questions";

export type Status = "good" | "check" | "act";
export type Sex = "male" | "female";
export const PERSON_GENOTYPES = ["AA", "AS", "AC", "SS", "SC", "CC"] as const;
export type PersonGenotype = (typeof PERSON_GENOTYPES)[number];

export interface Facts {
  dob?: string;
  /** Only when there is no date of birth. */
  age?: number;
  sex?: Sex;
  height?: number;
  weight?: number;
  sbp?: number;
  dbp?: number;
  smoker?: boolean;
  genotype?: PersonGenotype;
  diabetes?: boolean;
  /** When these facts were last changed (ISO). */
  at?: string;
}

export interface Person {
  /** "me" or a family member's id (or a local id when not signed in). */
  id: string;
  name: string;
  /** "me", or the family relation (mother, father, child...). */
  relation: string;
  facts: Facts;
  /** Result card statuses from their last check: heart, bp, sleep, mood... */
  statuses: Partial<Record<string, Status>>;
}

export const RELATION_WORD: Record<string, string> = {
  me: "You", mother: "Mum", father: "Dad", child: "Child", spouse: "Partner", grandparent: "Grandparent", sibling: "Brother or sister", other: "Family",
};

const DOB = /^\d{4}-\d{2}-\d{2}$/;
const n = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 10) / 10 : undefined);

/** Whole years from a date of birth. */
export function yearsFrom(dob: string, today: Date = new Date()): number {
  const [y, m, d] = dob.split("-").map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age--;
  return age;
}

export function ageNow(f: Facts, today: Date = new Date()): number | null {
  if (f.dob && DOB.test(f.dob)) return yearsFrom(f.dob, today);
  return typeof f.age === "number" ? f.age : null;
}

/** The facts in a Poveon check's answers. */
export function factsFromAnswers(a: Answers | null | undefined, at?: string): Facts {
  if (!a) return {};
  const bp = a.bp_known === "yes" && a.bp && typeof a.bp === "object" && !Array.isArray(a.bp) ? (a.bp as BpValue) : null;
  return clean({
    dob: a.dob, age: a.age, sex: a.sex,
    height: a.height, weight: a.weight,
    sbp: bp?.sbp, dbp: bp?.dbp,
    smoker: a.smoking === "current" ? true : a.smoking === "never" || a.smoking === "former" ? false : undefined,
    diabetes: a.diabetes_dx === "yes" ? true : a.diabetes_dx === "no" ? false : undefined,
    at,
  });
}

/** Keeps only sensible values. Used for anything sent from a browser. */
export function cleanFacts(input: unknown): Facts {
  if (!input || typeof input !== "object") return {};
  return clean(input as Record<string, unknown>);
}

function clean(r: Record<string, unknown>): Facts {
  const out: Facts = {};
  if (typeof r.dob === "string" && DOB.test(r.dob) && !Number.isNaN(Date.parse(r.dob))) out.dob = r.dob;
  const age = n(r.age, 0, 120); if (age !== undefined) out.age = Math.floor(age);
  if (r.sex === "male" || r.sex === "female") out.sex = r.sex;
  const h = n(r.height, 40, 250); if (h !== undefined) out.height = h;
  const w = n(r.weight, 2, 300); if (w !== undefined) out.weight = w;
  const s = n(r.sbp, 70, 260); if (s !== undefined) out.sbp = Math.round(s);
  const d = n(r.dbp, 40, 160); if (d !== undefined) out.dbp = Math.round(d);
  if (typeof r.smoker === "boolean") out.smoker = r.smoker;
  if (typeof r.diabetes === "boolean") out.diabetes = r.diabetes;
  if (PERSON_GENOTYPES.includes(r.genotype as PersonGenotype)) out.genotype = r.genotype as PersonGenotype;
  if (typeof r.at === "string" && !Number.isNaN(Date.parse(r.at))) out.at = r.at;
  return out;
}

/** Layers of facts, newest wins (a layer without a date counts as oldest). */
export function mergeFacts(...layers: (Facts | null | undefined)[]): Facts {
  const sorted = layers.filter((l): l is Facts => !!l).map((l, i) => ({ l, i })).sort((a, b) => (Date.parse(a.l.at ?? "") || 0) - (Date.parse(b.l.at ?? "") || 0) || a.i - b.i);
  const out: Facts = {};
  for (const { l } of sorted) for (const [k, v] of Object.entries(l)) if (v !== undefined && v !== null) (out as Record<string, unknown>)[k] = v;
  // A typed age is older news than a date of birth from the same or a newer layer.
  if (out.dob) delete out.age;
  return out;
}

/** Statuses from a check's result cards. */
export function statusesFrom(results: unknown): Partial<Record<string, Status>> {
  const cards = (results as { cards?: { id?: string; status?: string }[] } | null)?.cards;
  const out: Partial<Record<string, Status>> = {};
  if (Array.isArray(cards)) for (const c of cards) if (c?.id && (c.status === "good" || c.status === "check" || c.status === "act")) out[c.id] = c.status;
  return out;
}

/** "Mum · 64" style line under a name. */
export function personLine(p: Person, today: Date = new Date()): string {
  const age = ageNow(p.facts, today);
  return [p.id === "me" ? "You" : RELATION_WORD[p.relation] ?? "Family", age !== null ? `${age}` : null].filter(Boolean).join(" · ");
}

/** "you" or the person's first name, for sentences. */
export const callName = (p: Pick<Person, "id" | "name">) => (p.id === "me" ? "you" : shortName(p.name));
/** "your" or "Ada's". */
export const possessive = (p: Pick<Person, "id" | "name">) => (p.id === "me" ? "your" : `${shortName(p.name)}'s`);
/** "Mama Ngozi" stays whole (it's what people call her); "Adaeze Okonkwo-Bello" becomes "Adaeze". */
export const shortName = (name: string) => (name.length <= 14 ? name : name.split(" ")[0]);
