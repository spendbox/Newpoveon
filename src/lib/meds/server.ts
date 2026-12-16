import "server-only";
import { ageOf, type Answers } from "@/lib/questions";
import { supabaseAdmin } from "@/lib/supabase/server";
import { listMembers } from "@/lib/family/server";
import { ageInMonths } from "@/lib/family/members";
import { lagosDay } from "@/lib/plan/engine";
import { loadIntake } from "@/lib/pove-call/intake";
import { CONDITIONS, cleanMedSettings, NO_MED_SETTINGS, type Condition, type MedSettings } from "./formulary";
import { cycleLine, cycleView, type CycleView, type Period } from "./cycle";
import { cleanConditions, type HeardFacts, type MedPlan, type OnFile } from "./safety";

/**
 * Where medicines, health details and the cycle tracker are stored (SQL 41). Every read falls back
 * quietly before SQL 41 is run, so the rest of the app keeps working.
 */
const db = () => supabaseAdmin();

export interface HealthProfile {
  allergies: string[];
  no_allergies: boolean;
  conditions: Condition[];
  other_conditions: string;
  no_conditions: boolean;
  medicines: string[];
  no_medicines: boolean;
  pregnant: "yes" | "no" | "maybe" | null;
  pregnant_at: string | null;
  breastfeeding: boolean | null;
  updated_at: string | null;
}
export const EMPTY_PROFILE: HealthProfile = { allergies: [], no_allergies: false, conditions: [], other_conditions: "", no_conditions: false, medicines: [], no_medicines: false, pregnant: null, pregnant_at: null, breastfeeding: null, updated_at: null };

export async function loadHealthProfile(userId: string): Promise<HealthProfile> {
  const { data, error } = await db().from("health_profiles").select("*").eq("user_id", userId).maybeSingle();
  if (error || !data) return EMPTY_PROFILE;
  return { ...EMPTY_PROFILE, ...data, conditions: cleanConditions(data.conditions) } as HealthProfile;
}

const cleanItems = (x: unknown, max = 20) => [...new Set((Array.isArray(x) ? x : []).filter((s): s is string => typeof s === "string").map((s) => s.replace(/\s+/g, " ").trim().slice(0, 60)).filter((s) => s.length > 1))].slice(0, max);

/** Save what they filled in on "My health details". */
export async function saveHealthProfile(userId: string, p: Partial<HealthProfile>) {
  const allergies = cleanItems(p.allergies), medicines = cleanItems(p.medicines), conditions = cleanConditions(p.conditions);
  const pregnant = p.pregnant === "yes" || p.pregnant === "no" || p.pregnant === "maybe" ? p.pregnant : null;
  const before = await loadHealthProfile(userId);
  const row = {
    user_id: userId, allergies, no_allergies: !allergies.length && !!p.no_allergies,
    conditions, other_conditions: String(p.other_conditions ?? "").slice(0, 300), no_conditions: !conditions.length && !p.other_conditions && !!p.no_conditions,
    medicines, no_medicines: !medicines.length && !!p.no_medicines,
    pregnant, pregnant_at: pregnant ? (pregnant === before.pregnant && before.pregnant_at ? before.pregnant_at : new Date().toISOString()) : null,
    breastfeeding: typeof p.breastfeeding === "boolean" ? p.breastfeeding : null, updated_at: new Date().toISOString(),
  };
  const { error } = await db().from("health_profiles").upsert(row, { onConflict: "user_id" });
  if (error) throw new Error(/does not exist|schema cache/.test(error.message) ? "Saving isn't switched on yet (SQL 41)." : "We couldn't save that just now. Please try again.");
}

/** Add what the patient said about themselves on a call (never removes anything). Returns what changed, in plain words. */
export async function addFromCall(userId: string, h: Partial<HeardFacts>): Promise<string[]> {
  const p = await loadHealthProfile(userId);
  const changed: string[] = [];
  const newAllergies = cleanItems(h.allergies).filter((a) => !p.allergies.some((x) => x.toLowerCase() === a.toLowerCase()));
  const newConditions = cleanConditions(h.conditions).filter((c) => !p.conditions.includes(c));
  const newMeds = cleanItems(h.medicines).filter((m) => !p.medicines.some((x) => x.toLowerCase() === m.toLowerCase()));
  if (newAllergies.length) changed.push(`allergies: ${newAllergies.join(", ")}`);
  if (newConditions.length) changed.push(`conditions: ${newConditions.map((c) => CONDITIONS[c].toLowerCase()).join(", ")}`);
  if (newMeds.length) changed.push(`medicines: ${newMeds.join(", ")}`);
  const pregnant = h.pregnant === "yes" || h.pregnant === "no" || h.pregnant === "maybe" ? h.pregnant : null;
  const bf = h.breastfeeding === "yes" ? true : h.breastfeeding === "no" ? false : null;
  const next: Partial<HealthProfile> = {
    allergies: [...p.allergies, ...newAllergies], no_allergies: (p.no_allergies || !!h.no_allergies),
    conditions: [...p.conditions, ...newConditions], other_conditions: p.other_conditions, no_conditions: p.no_conditions || !!h.no_conditions,
    medicines: [...p.medicines, ...newMeds], no_medicines: p.no_medicines || !!h.no_medicines,
    pregnant: pregnant ?? p.pregnant, breastfeeding: bf ?? p.breastfeeding,
  };
  const anything = changed.length || (pregnant && pregnant !== p.pregnant) || (bf != null && bf !== p.breastfeeding) || (h.no_allergies && !p.no_allergies) || (h.no_conditions && !p.no_conditions) || (h.no_medicines && !p.no_medicines);
  if (!anything) return [];
  await saveHealthProfile(userId, next);
  return changed;
}

/* ---------------------------------------------------------------- Cycle tracker */

export async function listPeriods(userId: string): Promise<Period[]> {
  const { data, error } = await db().from("cycle_periods").select("start_day, end_day").eq("user_id", userId).order("start_day", { ascending: false }).limit(24);
  if (error) return [];
  return (data ?? []).map((r) => ({ start: r.start_day as string, end: (r.end_day as string | null) ?? null }));
}
const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function logPeriod(userId: string, start: string, end: string | null) {
  if (!isDay(start) || start > lagosDay()) throw new Error("Please pick the day it started (not in the future).");
  const e = isDay(end) && end >= start ? end : null;
  const { error } = await db().from("cycle_periods").upsert({ user_id: userId, start_day: start, end_day: e }, { onConflict: "user_id,start_day" });
  if (error) throw new Error(/does not exist|schema cache/.test(error.message) ? "Saving isn't switched on yet (SQL 41)." : "We couldn't save that just now.");
}
export async function removePeriod(userId: string, start: string) {
  if (!isDay(start)) return;
  await db().from("cycle_periods").delete().eq("user_id", userId).eq("start_day", start);
}

/* ---------------------------------------------------------------- What's on file for a person */

/** Long-term conditions their health check already tells us about. */
function conditionsFromCheck(a: Answers): Condition[] {
  const out: Condition[] = [];
  if (a.told_high_bp === "yes") out.push("hypertension");
  if (a.diabetes_dx === "yes") out.push("diabetes");
  const k = Array.isArray(a.kidney_conditions) ? (a.kidney_conditions as string[]) : [];
  if (k.includes("ckd")) out.push("kidney");
  if (k.includes("heart_failure")) out.push("heart_failure");
  if (k.includes("sickle")) out.push("sickle_cell");
  return out;
}

/** A pregnancy answer older than 30 days isn't trusted (things change). A missed period makes it "maybe". */
export function pregnancyNow(p: Pick<HealthProfile, "pregnant" | "pregnant_at">, cycle: CycleView | null, now = Date.now()): "yes" | "no" | "maybe" | null {
  const fresh = p.pregnant && p.pregnant_at && now - new Date(p.pregnant_at).getTime() < 30 * 86_400_000 ? p.pregnant : null;
  if (cycle?.missed && fresh !== "yes" && !(fresh === "no" && p.pregnant_at && new Date(p.pregnant_at).toISOString().slice(0, 10) > cycle.nextPeriod)) return "maybe";
  return fresh;
}

/** The patient's own details for the medicine checks. */
export async function onFileForPatient(userId: string): Promise<OnFile> {
  const [profile, intake, check, periods] = await Promise.all([
    loadHealthProfile(userId),
    loadIntake(userId),
    db().from("screenings").select("answers, results").eq("user_id", userId).eq("paid", true).order("created_at", { ascending: false }).limit(1).maybeSingle().then((r) => r.data as { answers: Answers; results: { sex?: string } | null } | null, () => null),
    listPeriods(userId),
  ]);
  const a = (check?.answers ?? {}) as Answers;
  const age = ageOf(a) ?? intake.age;
  const sexRaw = check?.results?.sex ?? intake.sex;
  const sex = sexRaw === "male" || sexRaw === "female" ? sexRaw : null;
  const cycle = sex === "female" ? cycleView(periods, lagosDay()) : null;
  return {
    name: null, ageMonths: age == null ? null : age * 12, sex,
    pregnant: pregnancyNow(profile, cycle), breastfeeding: profile.breastfeeding,
    allergies: profile.allergies, noAllergies: profile.no_allergies,
    conditions: [...new Set([...profile.conditions, ...conditionsFromCheck(a)])], noConditions: profile.no_conditions,
    medicines: profile.medicines, noMedicines: profile.no_medicines,
  };
}

/** A family member's age and sex from My family (matched by first name), when the medicines are for them. */
export async function onFileForMember(userId: string, name: string): Promise<OnFile> {
  const first = name.trim().split(/\s+/)[0]?.toLowerCase();
  const m = first ? (await listMembers(userId).catch(() => [])).find((x) => x.name.split(" ")[0].toLowerCase() === first) : undefined;
  return m ? { name: m.name, ageMonths: ageInMonths(m.dob), sex: m.sex } : { name: name.trim() || null, ageMonths: null, sex: null };
}

/** Their health details as lines for Dr. Pove. */
export async function healthLines(userId: string): Promise<string> {
  const [p, periods, plans, onFile] = await Promise.all([loadHealthProfile(userId), listPeriods(userId), listPlans(userId, 3).catch(() => []), onFileForPatient(userId).catch(() => null)]);
  const out: string[] = [];
  out.push(`Allergies: ${p.allergies.length ? p.allergies.join(", ") : p.no_allergies ? "none known (they said so)" : "not recorded: ask before suggesting any medicine"}.`);
  out.push(`Long-term conditions: ${onFile?.conditions?.length ? onFile.conditions.map((c) => CONDITIONS[c]).join(", ") : p.no_conditions ? "none (they said so)" : "not recorded"}${p.other_conditions ? `; also: ${p.other_conditions}` : ""}.`);
  out.push(`Medicines they take: ${p.medicines.length ? p.medicines.join(", ") : p.no_medicines ? "none (they said so)" : "not recorded: ask before suggesting any medicine"}.`);
  if (onFile?.sex === "female") {
    out.push(`Pregnant: ${onFile.pregnant ?? "not recorded recently: ask before suggesting any medicine"}. Breastfeeding: ${p.breastfeeding == null ? "not recorded" : p.breastfeeding ? "yes" : "no"}.`);
    const c = cycleLine(cycleView(periods, lagosDay()));
    if (c) out.push(`Cycle tracker: ${c}`);
  }
  if (plans.length) out.push(`Medicine plans you sent before: ${plans.map((pl) => `${pl.created_at.slice(0, 10)}${pl.person ? ` for ${pl.person}` : ""}: ${pl.plan.items?.map((i) => i.name).join(", ") || "nothing passed the checks"}`).join("; ")}.`);
  return `THEIR HEALTH DETAILS (from "My health details" in the app; they can change them there)\n- ${out.join("\n- ")}`;
}

/* ---------------------------------------------------------------- Medicine plans */

export interface PlanRow { id: string; call_id: string | null; person: string | null; plan: MedPlan; opened_at: string | null; created_at: string }

export async function savePlan(userId: string, callId: string, person: string | null, plan: MedPlan): Promise<string | null> {
  // A call that ends twice keeps one plan.
  await db().from("pove_med_plans").delete().eq("user_id", userId).eq("call_id", callId);
  const { data, error } = await db().from("pove_med_plans").insert({ user_id: userId, call_id: callId, person, plan }).select("id").single();
  if (error) { console.error("[med plan]", error.message); return null; }
  return data.id as string;
}
export async function listPlans(userId: string, limit = 30): Promise<PlanRow[]> {
  const { data, error } = await db().from("pove_med_plans").select("id, call_id, person, plan, opened_at, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit);
  if (error) return [];
  return (data ?? []) as PlanRow[];
}
export async function getPlan(userId: string, id: string): Promise<PlanRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db().from("pove_med_plans").select("id, call_id, person, plan, opened_at, created_at").eq("user_id", userId).eq("id", id).maybeSingle();
  if (data && !data.opened_at) await db().from("pove_med_plans").update({ opened_at: new Date().toISOString() }).eq("id", id);
  return (data as PlanRow | null) ?? null;
}
export async function recentPlans(limit = 40): Promise<(PlanRow & { user_id: string })[]> {
  const { data, error } = await db().from("pove_med_plans").select("id, user_id, call_id, person, plan, opened_at, created_at").order("created_at", { ascending: false }).limit(limit);
  if (error) return [];
  return (data ?? []) as (PlanRow & { user_id: string })[];
}

/* ---------------------------------------------------------------- Admin: the medicine list */

export async function medSettings(): Promise<MedSettings> {
  const { data, error } = await db().from("booking_settings").select("pove_meds").eq("id", 1).maybeSingle();
  if (error || !data) return NO_MED_SETTINGS;
  return cleanMedSettings(data.pove_meds);
}
export async function saveMedSettings(s: MedSettings) {
  const { error } = await db().from("booking_settings").update({ pove_meds: cleanMedSettings(s) }).eq("id", 1);
  if (error) throw new Error("Couldn't save. Has SQL 41 been run?");
}
