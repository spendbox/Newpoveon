import { z } from "zod";
import { READY_TOOLS } from "@/lib/tools/registry";
import { MED_SLUGS } from "@/lib/meds/formulary";
import { APP_LINKS, PERSON_RELATIONS, type Summary } from "./util";

/** Tools a plan item can open (filling the tool in ticks the item off). */
export const PLAN_TOOLS = ["none", ...READY_TOOLS.map((t) => t.slug).filter((x) => x !== "family-watch" && x !== "genotype" && x !== "lab-explainer")] as [string, ...string[]];

/**
 * The shape of the summary written after a call. It's shown to the model as a description and checked
 * here in code (`coerceSummary`), not enforced by the API: forcing it there became too big to accept.
 */
export const SummarySchema = z.object({
  headline: z.string(), told_me: z.array(z.string()), may_be: z.array(z.string()), can_do: z.array(z.string()), warning_signs: z.array(z.string()), tests: z.array(z.string()),
  see_doctor: z.enum(["emergency", "soon", "routine", "not_needed"]), see_doctor_reason: z.string(), questions_for_doctor: z.array(z.string()),
  plan: z.array(z.object({ task: z.string(), why: z.string(), how: z.string(), when: z.enum(["today", "daily", "this_week"]), person: z.string(), tool: z.enum(PLAN_TOOLS) })), plan_days: z.number().int(),
  requests: z.array(z.object({ title: z.string(), link: z.enum(APP_LINKS) })),
  suggested_tests: z.array(z.object({ name: z.string(), why: z.string() })),
  answer_updates: z.array(z.object({ question_id: z.string(), answer: z.string() })),
  patient_details: z.object({ full_name: z.string(), sex: z.enum(["male", "female", "unknown"]), age: z.number().int() }),
  med_facts: z.object({
    for_person: z.string(), age_years: z.number().int(), age_months: z.number().int(), sex: z.enum(["male", "female", "unknown"]),
    pregnant: z.enum(["yes", "no", "maybe", "not_asked"]), breastfeeding: z.enum(["yes", "no", "not_asked"]),
    allergies: z.array(z.string()), no_allergies: z.boolean(), conditions: z.array(z.string()), no_conditions: z.boolean(), medicines: z.array(z.string()), no_medicines: z.boolean(),
  }),
  medicines: z.array(z.object({ slug: z.enum(MED_SLUGS), reason: z.string() })),
  med_review: z.array(z.string()),
  new_people: z.array(z.object({ name: z.string(), relation: z.enum(PERSON_RELATIONS), sex: z.enum(["male", "female", "unknown"]), age_years: z.number().int(), family: z.string() })),
});

/** The shape written out for the model to follow. */
export const SUMMARY_SHAPE = JSON.stringify(z.toJSONSchema(SummarySchema));

type O = Record<string, unknown>;
const obj = (x: unknown): O => (x && typeof x === "object" && !Array.isArray(x) ? (x as O) : {});
const str = (x: unknown, max = 600) => (typeof x === "string" ? x.trim().slice(0, max) : "");
const strs = (x: unknown, n = 20) => (Array.isArray(x) ? x.map((v) => str(v)).filter(Boolean).slice(0, n) : []);
const int = (x: unknown, d = 0) => (typeof x === "number" && Number.isFinite(x) ? Math.round(x) : d);
const pick = <T extends string>(x: unknown, ok: readonly T[], d: T): T => (typeof x === "string" && (ok as readonly string[]).includes(x) ? (x as T) : d);
const list = (x: unknown, n = 20) => (Array.isArray(x) ? x.map(obj).slice(0, n) : []);
const SEX = ["male", "female", "unknown"] as const;

/**
 * Read the model's summary safely: anything missing gets a safe default, anything not on an allowed
 * list is dropped or set to its safe value (a medicine not on the list is never kept). Null if it isn't a summary.
 */
export function coerceSummary(raw: unknown): Summary | null {
  const r = obj(raw);
  const headline = str(r.headline, 200);
  if (!headline) return null;
  const pd = obj(r.patient_details), mf = obj(r.med_facts);
  const out = {
    headline,
    told_me: strs(r.told_me), may_be: strs(r.may_be), can_do: strs(r.can_do), warning_signs: strs(r.warning_signs), tests: strs(r.tests),
    see_doctor: pick(r.see_doctor, ["emergency", "soon", "routine", "not_needed"] as const, "routine"),
    see_doctor_reason: str(r.see_doctor_reason), questions_for_doctor: strs(r.questions_for_doctor),
    plan: list(r.plan).map((p) => ({ task: str(p.task, 200), why: str(p.why), how: str(p.how), when: pick(p.when, ["today", "daily", "this_week"] as const, "this_week"), person: str(p.person, 80), tool: pick(p.tool, PLAN_TOOLS, "none") })).filter((p) => p.task),
    plan_days: Math.min(28, Math.max(1, int(r.plan_days, 7))),
    requests: list(r.requests).map((q) => ({ title: str(q.title, 200), link: pick(q.link, APP_LINKS, "none") })).filter((q) => q.title),
    suggested_tests: list(r.suggested_tests).map((t) => ({ name: str(t.name, 120), why: str(t.why) })).filter((t) => t.name),
    answer_updates: list(r.answer_updates).map((a) => ({ question_id: str(a.question_id, 60), answer: str(a.answer, 120) })).filter((a) => a.question_id && a.answer),
    patient_details: { full_name: str(pd.full_name, 120), sex: pick(pd.sex, SEX, "unknown"), age: int(pd.age) },
    med_facts: {
      for_person: str(mf.for_person, 80), age_years: int(mf.age_years), age_months: int(mf.age_months), sex: pick(mf.sex, SEX, "unknown"),
      pregnant: pick(mf.pregnant, ["yes", "no", "maybe", "not_asked"] as const, "not_asked"), breastfeeding: pick(mf.breastfeeding, ["yes", "no", "not_asked"] as const, "not_asked"),
      allergies: strs(mf.allergies), no_allergies: mf.no_allergies === true, conditions: strs(mf.conditions), no_conditions: mf.no_conditions === true, medicines: strs(mf.medicines), no_medicines: mf.no_medicines === true,
    },
    medicines: list(r.medicines).filter((m) => (MED_SLUGS as readonly string[]).includes(String(m.slug))).map((m) => ({ slug: String(m.slug), reason: str(m.reason) })),
    med_review: strs(r.med_review),
    new_people: list(r.new_people).map((p) => ({ name: str(p.name, 80), relation: pick(p.relation, PERSON_RELATIONS, "other"), sex: pick(p.sex, SEX, "unknown"), age_years: int(p.age_years), family: str(p.family, 80) })).filter((p) => p.name),
  };
  return out as unknown as Summary;
}

/** Take the JSON object out of the model's reply (it may wrap it in a code fence). */
export function parseSummaryText(text: string): Summary | null {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return coerceSummary(JSON.parse(text.slice(a, b + 1))); } catch { return null; }
}
