import "server-only";
import { CONSENT_TEXT } from "@/lib/consent";
import { isComplete, sanitizeAnswers, type Answers } from "@/lib/questions";
import { computeResults, RESULTS_VERSION } from "@/lib/scoring/results";
import { insertScreening } from "@/lib/screening-insert";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken, sha256 } from "@/lib/tokens";
import { listMembers } from "@/lib/family/server";
import { myFamilies } from "@/lib/families/server";
import { formularyText } from "@/lib/meds/formulary";
import { buildPlan, mergeFacts } from "@/lib/meds/safety";
import { addFromCall, addFromCallForMember, healthLines, medSettings, memberNamed, onFileForMember, onFileForPatient, savePlan } from "@/lib/meds/server";
import { RELATION_LABEL } from "@/lib/family/members";
import { lagosDate } from "@/lib/checklist";
import { applyEdits, questionCatalog } from "./answer-edits";
import { addTasks, clearOpenTasksOfCall, hasTasksForCall } from "./tasks";
import { tasksFromSummary, type SeeDoctor, type Summary } from "./util";

/**
 * What Dr. Pove does when a call ends: puts his plan, the patient's requests and suggested tests on
 * the Home checklist, and changes health check answers the patient corrected on the call. Changed
 * answers are saved as a new entry in their history, so their results, progress and wellbeing
 * update the normal way.
 */
const db = () => supabaseAdmin();

async function latestCheck(userId: string) {
  const { data } = await db().from("screenings").select("answers, email").eq("user_id", userId).eq("paid", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
  return data as { answers: Answers; email: string } | null;
}

/** Extra facts the summary step needs: the questions with current answers, and the family's names. */
export async function summaryExtras(userId: string): Promise<string> {
  const [check, members, families, meds, health] = await Promise.all([latestCheck(userId).catch(() => null), listMembers(userId).catch(() => []), myFamilies(userId).catch(() => []), medSettings().catch(() => undefined), healthLines(userId).catch(() => "")]);
  const parts: string[] = [];
  if (check?.answers) parts.push(`THEIR HEALTH CHECK QUESTIONS (id | question | current answer | allowed answer):\n${questionCatalog(check.answers)}`);
  else parts.push("They have no health check yet, so answer_updates must be empty.");
  parts.push(members.length ? `FAMILY IN THEIR ACCOUNT: ${members.map((m) => `${m.name} (${RELATION_LABEL[m.relation].toLowerCase()})`).join(", ")}` : "FAMILY IN THEIR ACCOUNT: nobody yet.");
  parts.push(families.length ? `THEIR FAMILIES (groups in the app): ${families.map((f) => `"${f.name}"`).join(", ")}` : "THEIR FAMILIES (groups in the app): none, so new_people family must be \"\".");
  if (health) parts.push(health);
  parts.push(formularyText(meds));
  return parts.join("\n\n");
}

/** Names of the people already in My family, so the summary doesn't offer them again. */
export async function familyNames(userId: string): Promise<string[]> {
  return (await listMembers(userId)).map((m) => m.name);
}

async function saveAnswerEdits(userId: string, edits: NonNullable<Summary["answer_updates"]>): Promise<{ changed: string[]; skipped: string[] }> {
  const check = await latestCheck(userId);
  if (!check?.answers || !edits.length) return { changed: [], skipped: [] };
  // Try every change; if one opens new questions that need answering, keep the rest and leave that one to the patient.
  let { answers, changed } = applyEdits(check.answers, edits);
  let skipped: string[] = [];
  if (!isComplete(sanitizeAnswers(answers))) {
    answers = check.answers; changed = []; skipped = [];
    for (const e of edits) {
      const step = applyEdits(answers, [e]);
      if (!step.changed.length) continue;
      if (isComplete(sanitizeAnswers(step.answers))) { answers = step.answers; changed.push(...step.changed); }
      else skipped.push(e.question_id);
    }
  }
  if (!changed.length) return { changed, skipped };
  const clean = sanitizeAnswers(answers);
  const results = computeResults(clean);
  const sb = db();
  const { error } = await insertScreening(sb, {
    user_id: userId, email: check.email, answers: clean, results, results_version: RESULTS_VERSION, paid: true,
    heart_age: results.heart?.heartAge.value ?? null, risk_percent: results.heart?.riskPercent ?? null, wellbeing_score: results.wellbeing?.score ?? null,
    consent_at: new Date().toISOString(), consent_text: `${CONSENT_TEXT} (updated by Dr. Pove)`, owner_token_hash: sha256(randomToken()),
  });
  if (error) { console.error("[pove answers]", error.message); return { changed: [], skipped }; }
  await sb.from("profiles").update({ latest_answers: clean, updated_at: new Date().toISOString() }).eq("id", userId);
  return { changed, skipped };
}

/** Run everything a call's summary asks for. Returns what was done, in plain words. */
export async function applyCallActions(userId: string, callId: string, s: Summary, seeDoctor: SeeDoctor | null, endedAt: string): Promise<string[]> {
  const done: string[] = [];
  const start = lagosDate(endedAt);
  try {
    const { changed, skipped } = await saveAnswerEdits(userId, Array.isArray(s.answer_updates) ? s.answer_updates : []);
    if (changed.length) done.push(`Updated your health check: ${changed.join("; ")}.`);
    const drafts = tasksFromSummary(s, seeDoctor);
    if (skipped.length) drafts.push({ title: "Finish updating your health check answers", body: null, detail: "A change you asked for opens new questions only you can answer.", href: "/account/edit", person: null, repeat: "week", source: "request" });
    // A call that was picked up again ends twice: its untouched items make way for the new plan.
    await clearOpenTasksOfCall(userId, callId);
    if (drafts.length) {
      const n = await addTasks(userId, callId, drafts, start, Number(s.plan_days) || 7);
      if (n) done.push(`Added ${n} item${n === 1 ? "" : "s"} to your checklist on Home.`);
    }
  } catch (e) { console.error("[pove actions]", (e as Error).message); }
  try { done.push(...(await medicineActions(userId, callId, s))); } catch (e) { console.error("[pove meds]", (e as Error).message); }
  return done;
}

/** A review note must never tell anyone to change a medicine or give a dose. Exported for tests. */
export const safeReviewNote = (n: unknown) => typeof n === "string" && n.trim().length > 5 && !/\b(stop|start|skip|double|increase|decrease|reduce|switch)\b/i.test(n) && !/\d\s?(mg|ml|mcg|g)\b/i.test(n);

/**
 * Medicines: what the patient said about their own allergies, conditions and medicines goes into
 * their health details; then every medicine Dr. Pove suggested is checked (safety.ts) and the ones
 * that pass become a medicine plan on Home. The summary keeps a short copy for the call page.
 */
async function medicineActions(userId: string, callId: string, s: Summary): Promise<string[]> {
  const done: string[] = [];
  const heard = s.med_facts;
  const forPerson = (heard?.for_person ?? "").trim();
  if (heard && !forPerson) {
    const added = await addFromCall(userId, heard).catch(() => []);
    if (added.length) done.push(`Added to your health details: ${added.join("; ")}.`);
  } else if (heard && forPerson) {
    // Someone in My family: what was said about them goes on their page too.
    const m = await memberNamed(userId, forPerson).catch(() => null);
    const added = m ? await addFromCallForMember(userId, m.id, heard).catch(() => []) : [];
    if (m && added.length) done.push(`Added to ${m.name}'s health details: ${added.join("; ")}.`);
  }
  const picks = (s.medicines ?? []).filter((m) => m && typeof m.slug === "string");
  if (!picks.length) return done;
  const [onFile, settings] = await Promise.all([forPerson ? onFileForMember(userId, forPerson) : onFileForPatient(userId), medSettings()]);
  const patient = mergeFacts(heard, onFile);
  const plan = buildPlan(picks, patient, settings);
  const aiNotes = (s.med_review ?? []).filter(safeReviewNote).slice(0, 3).map((n) => `${n.trim().replace(/[.]?$/, ".")} Ask your pharmacist or doctor before changing anything.`);
  plan.review = [...aiNotes, ...plan.review.filter((r) => !aiNotes.length || !r.startsWith("We couldn't check"))].slice(0, 6);
  const person = patient.name ?? (forPerson || null);
  const id = await savePlan(userId, callId, person, plan);
  s.med_plan = { id, person: person ?? "", items: plan.items.map((i) => ({ name: i.name, dose: i.dose })), left_out: plan.left_out.length };
  if (plan.items.length) done.push(`Sent a medicine plan${person ? ` for ${person}` : ""} to Home (${plan.items.length} medicine${plan.items.length === 1 ? "" : "s"}). Show it to a pharmacist before you buy.`);
  else done.push("The medicines discussed didn't pass the safety checks, so none were added. Please ask a pharmacist.");
  return done;
}

/** Calls that ended before checklists existed (or before SQL 35): move their plan over once. */
export async function convertOldPlans(userId: string): Promise<void> {
  const { data } = await db().from("dr_pove_calls").select("id, summary, see_doctor, ended_at").eq("user_id", userId).eq("status", "ended").not("summary", "is", null).order("ended_at", { ascending: false }).limit(3);
  for (const c of (data ?? []) as { id: string; summary: Summary; see_doctor: SeeDoctor | null; ended_at: string | null }[]) {
    if (!c.ended_at || Date.now() - Date.parse(c.ended_at) > 14 * 86_400_000) continue;
    if (await hasTasksForCall(c.id)) continue;
    const drafts = tasksFromSummary(c.summary, c.see_doctor);
    if (drafts.length) await addTasks(userId, c.id, drafts, lagosDate(c.ended_at), Number(c.summary.plan_days) || 7);
  }
}
