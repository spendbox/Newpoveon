import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";

const db = () => supabaseAdmin();

/** Who the patient is (name, sex, age), as they told Dr. Pove on a call. */

export interface Intake { full_name: string | null; sex: "male" | "female" | null; age: number | null }
export const NO_INTAKE: Intake = { full_name: null, sex: null, age: null };

/** Today's age from an age given earlier (a year later, they're a year older). Exported for tests. */
export function ageNow(age: number | null, ageAt: string | null, now = Date.now()): number | null {
  if (age == null) return null;
  const years = ageAt ? Math.floor((now - Date.parse(ageAt)) / (365.25 * 86_400_000)) : 0;
  return age + Math.max(0, years || 0);
}

export async function loadIntake(userId: string): Promise<Intake> {
  const { data, error } = await db().from("pove_intake").select("full_name, sex, age, age_at").eq("user_id", userId).maybeSingle();
  if (error || !data) return NO_INTAKE;
  return { full_name: data.full_name ?? null, sex: data.sex ?? null, age: ageNow(data.age ?? null, data.age_at ?? null) };
}

/** Clean what the AI heard: a short name, male/female, an age from 0 to 120. Anything else is left out. Exported for tests. */
export function cleanIntake(d: { full_name?: unknown; sex?: unknown; age?: unknown } | null | undefined): Partial<Intake> {
  const out: Partial<Intake> = {};
  const name = typeof d?.full_name === "string" ? d.full_name.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  if (name && !/^(unknown|n\/a|none|patient)$/i.test(name)) out.full_name = name;
  if (d?.sex === "male" || d?.sex === "female") out.sex = d.sex;
  const age = typeof d?.age === "number" ? Math.round(d.age) : NaN;
  if (Number.isFinite(age) && age >= 1 && age <= 120) out.age = age;
  return out;
}

/**
 * Save who the patient is, from what they said in a call. Only fills in what they told Dr. Pove, and
 * never wipes what's known. A logged-in person with no name on their account gets it there too.
 */
export async function saveIntake(userId: string, raw: Parameters<typeof cleanIntake>[0]) {
  const d = cleanIntake(raw);
  if (!Object.keys(d).length) return;
  const row: Record<string, unknown> = { user_id: userId, updated_at: new Date().toISOString() };
  if (d.full_name) row.full_name = d.full_name;
  if (d.sex) row.sex = d.sex;
  if (d.age != null) { row.age = d.age; row.age_at = new Date().toISOString(); }
  const { error } = await db().from("pove_intake").upsert(row, { onConflict: "user_id" });
  if (error) { console.error("[pove intake]", error.message); return; }
  if (d.full_name) await db().from("profiles").update({ full_name: d.full_name }).eq("id", userId).is("full_name", null);
}

