import "server-only";
import { reviewLines } from "@/lib/doctors/review-lines";
import { createHash } from "node:crypto";
import { ageOf, num, type Answers, type BpValue } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";
import { supabaseAdmin } from "@/lib/supabase/server";
import { checkinStatus, CHECKINS } from "@/lib/checkins";
import { profileFrom } from "@/lib/cards/pick";
import { listMembers, latestByKind } from "@/lib/family/server";
import { ageText, RELATION_LABEL } from "@/lib/family/members";
import { familyPlan } from "@/lib/family/plan";
import { lagosDay } from "@/lib/plan/engine";
import { answersLines, resultsLines } from "./context";
import { loadTasks } from "./tasks";
import { lagosDate } from "@/lib/checklist";
import { SEE_DOCTOR, type SeeDoctor, type Summary } from "./util";
import { loadIntake, NO_INTAKE } from "./intake";

/**
 * Everything the app knows about a patient, as plain text for Dr. Pove: who they are and their
 * numbers, how those changed, their health check, check-ins due, tests to do, their checklist,
 * the family they look after, and earlier calls. Worked out fresh from the database, never guessed.
 */
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
type Row = { id: string; created_at: string; answers: Answers; results: Results; consent_text: string | null };

const kindOf = (c: string | null) => { const m = c?.match(/\[check-in:(\w+)\]/); return m ? `${m[1]} check-in` : c?.includes("updated by Dr. Pove") ? "answers updated by Dr. Pove" : c?.includes("updated from account") ? "answers updated" : "full health check"; };

/** Height, weight, BMI, waist and blood pressure from their answers. Exported for tests. */
export function bodyLine(a: Answers): string {
  const h = num(a, "height"), w = num(a, "weight"), waist = num(a, "waist");
  const bmi = h && w ? Math.round((w / (h / 100) ** 2) * 10) / 10 : null;
  const bp = a.bp && typeof a.bp === "object" && !Array.isArray(a.bp) ? (a.bp as BpValue) : null;
  return [h && `height ${h} cm`, w && `weight ${w} kg`, bmi && `BMI ${bmi}`, waist && `waist ${waist} cm`, bp && `last blood pressure ${bp.sbp}/${bp.dbp}`].filter(Boolean).join(", ");
}

/** How their numbers moved across checks and check-ins, oldest first. Exported for tests. */
export function trendLines(rows: Pick<Row, "created_at" | "answers" | "results" | "consent_text">[]): string[] {
  return [...rows].reverse().map((r) => {
    const a = r.answers ?? {};
    const bp = a.bp && typeof a.bp === "object" && !Array.isArray(a.bp) ? (a.bp as BpValue) : null;
    const bits = [r.results?.wellbeing && `wellbeing ${r.results.wellbeing.score}/100`, bp && `BP ${bp.sbp}/${bp.dbp}`, num(a, "weight") && `weight ${num(a, "weight")} kg`].filter(Boolean);
    return `${day.format(new Date(r.created_at))} (${kindOf(r.consent_text)}): ${bits.join(", ") || "no numbers"}`;
  });
}

/** A guest paid without an account. Dr. Pove knows, and says once how an account helps. */
export const GUEST_NOTE = `\nNOT LOGGED IN: this patient paid to talk to you without a Poveon account (a guest). You only know what they tell you here and in any earlier guest calls. Your summary and checklist still appear on their screen after the call. Near the end, mention once, briefly, that creating their free account (just their email) keeps their summary, checklist and your memory of them, and lets them take the free full health check. Never push it, and never make your help depend on it.`;

/** What Dr. Pove doesn't know yet about who they are, and how to find out. Exported for tests. */
export function missingNote(m: { name: boolean; age: boolean; sex: boolean }): string {
  const list = [m.name && "first name", m.age && "age", m.sex && "sex"].filter(Boolean) as string[];
  if (!list.length) return "";
  return `\nNOT KNOWN YET: ${list.join(", ")}. Ask for ${list.length > 1 ? "these" : "this"} naturally as part of taking their history, early on: a first name to greet them, and age and sex because they change what a complaint may be (ask sex only if it isn't clear from what they say). One short question at a time, never as a form. Whatever they tell you is saved to their profile after the call, so they won't be asked again. If they are calling about someone else (a child, a parent), ask that person's age and sex instead, and don't save them as the patient's own.`;
}

export interface Facts { text: string; fingerprint: string; name: string | null; hasCheck: boolean }

export async function gatherFacts(userId: string, excludeCallId?: string): Promise<Facts> {
  const sb = supabaseAdmin();
  const today = lagosDay();
  const [profile, hist, calls, members, tasks, intake, guest, reviews] = await Promise.all([
    sb.from("profiles").select("full_name").eq("id", userId).maybeSingle().then((r) => r.data, () => null),
    sb.from("screenings").select("id, created_at, answers, results, consent_text").eq("user_id", userId).eq("paid", true).order("created_at", { ascending: false }).limit(12).then((r) => (r.data ?? []) as Row[], () => [] as Row[]),
    sb.from("dr_pove_calls").select("id, created_at, summary, see_doctor").eq("user_id", userId).eq("status", "ended").order("created_at", { ascending: false }).limit(12).then((r) => r.data ?? [], () => []),
    listMembers(userId).catch(() => []),
    loadTasks(userId, today).catch(() => []),
    loadIntake(userId).catch(() => NO_INTAKE),
    sb.auth.admin.getUserById(userId).then((r) => Boolean(r.data.user?.is_anonymous), () => false),
    reviewLines(userId).catch(() => ({ text: "", key: "" })),
  ]);
  const out: string[] = [];
  const name = String(profile?.full_name ?? "").trim() || intake.full_name || null;
  const latest = hist[0];
  const a = (latest?.answers ?? {}) as Answers;
  const r = latest?.results;

  // Who they are.
  const age = ageOf(a) ?? intake.age;
  const sex = r?.sex ?? intake.sex;
  const who = [name ? `Name: ${name}` : "Name: not known", age != null && `age ${age}`, sex, bodyLine(a)].filter(Boolean).join("; ");
  out.push(`ABOUT THE PATIENT\n${who}.`);
  out.push(missingNote({ name: !name, age: age == null, sex: !sex }));
  if (guest) out.push(GUEST_NOTE);

  // Health check.
  if (r?.cards?.length) {
    out.push(`\nLATEST HEALTH CHECK RESULTS (${day.format(new Date(latest.created_at))}; screening estimates from their own answers, not a diagnosis):\n- ${resultsLines(r).join("\n- ")}`);
    const said = answersLines(a);
    if (said.length) out.push(`\nWHAT THEY ANSWERED (question, then their answer in quotes):\n- ${said.join("\n- ")}`);
    if (hist.length > 1) out.push(`\nHOW THEIR NUMBERS CHANGED (oldest first):\n- ${trendLines(hist).join("\n- ")}`);
    // Check-ins.
    const st = checkinStatus(hist, profileFrom(a, r));
    out.push(`\nCHECK-INS:\n- ${st.map((c) => `${CHECKINS[c.id].title}: ${c.due ? "DUE NOW" : `due in ${c.dueIn} days`}${c.last ? ` (last ${day.format(new Date(c.last))})` : ""}`).join("\n- ")}`);
  } else out.push("\nThey haven't done a health check yet. Suggest the free health check in the app when it fits.");

  // Tests.
  const doneTests = new Set(tasks.filter((t) => t.source === "test" && t.ref && t.done_at).map((t) => t.ref));
  const pending = (r?.reminders ?? []).filter((x) => !x.done && !doneTests.has(x.id));
  const suggested = tasks.filter((t) => t.source === "test" && !t.ref);
  if (pending.length || suggested.length) {
    out.push(`\nTESTS (on their Tests page and checklist):\n- ${[
      ...pending.map((x) => `${x.title}${x.urgent ? " (URGENT)" : ""}: ${x.detail}`),
      ...suggested.map((t) => `${t.title} (you suggested on a call${t.done_at ? "; they've done it" : ""})`),
    ].join("\n- ")}`);
  }

  // Their checklist right now.
  const open = tasks.filter((t) => t.source !== "test" && !t.done_at && t.end_day >= today);
  if (open.length) out.push(`\nON THEIR CHECKLIST NOW (from your earlier calls or their requests):\n- ${open.slice(0, 15).map((t) => `${t.title}${t.repeat === "daily" ? " (every day until " + t.end_day + ")" : ""}${t.person ? ` [for ${t.person}]` : ""}`).join("\n- ")}`);

  // Family.
  if (members.length) {
    const lines = await Promise.all(members.slice(0, 10).map(async (m) => {
      const latestE = await latestByKind(userId, m.id).catch(() => ({}));
      const plan = familyPlan(m, latestE, today, 4).map((p) => `${p.title}${p.detail ? ` (${p.detail})` : ""}`);
      const adult = (latestE as { adult?: { result: unknown } }).adult?.result as Results | undefined;
      const res = adult?.cards?.length ? ` Their check: ${adult.cards.map((c) => `${c.topic} ${c.value} (${c.status})`).join("; ")}.` : "";
      return `${m.name}, their ${RELATION_LABEL[m.relation].toLowerCase()}, ${ageText(m.dob)}, ${m.sex}${m.genotype && m.genotype !== "unknown" ? `, genotype ${m.genotype}` : ""}.${res}${plan.length ? ` To do: ${plan.join("; ")}.` : ""}`;
    }));
    out.push(`\nFAMILY THEY LOOK AFTER IN THE APP:\n- ${lines.join("\n- ")}`);
  }

  // Earlier calls.
  const past = (calls as { id: string; created_at: string; summary: Summary | null; see_doctor: SeeDoctor | null }[]).filter((c) => c.id !== excludeCallId && c.summary?.headline);
  if (past.length) {
    out.push(`\nEARLIER CALLS WITH YOU (newest first):\n- ${past.map((c) => {
      const s = c.summary!;
      return `${day.format(new Date(c.created_at))}: ${s.headline}. They said: ${s.told_me.slice(0, 4).join("; ")}.${s.may_be?.length ? ` May fit: ${s.may_be.slice(0, 2).join("; ")}.` : ""}${c.see_doctor ? ` Advice: ${SEE_DOCTOR[c.see_doctor].label}.` : ""}`;
    }).join("\n- ")}`);
  }

  // What a doctor said about earlier calls: it overrides Dr. Pove's own advice.
  if (reviews.text) out.push(reviews.text);

  const fingerprint = createHash("sha256").update(JSON.stringify([
    hist.map((h) => h.id), past.map((c) => c.id), members.map((m) => [m.id, m.dob, m.genotype]), reviews.key,
  ])).digest("hex").slice(0, 24);
  void lagosDate;
  return { text: out.join("\n"), fingerprint, name, hasCheck: !!r?.cards?.length };
}
