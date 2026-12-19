import "server-only";
import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken, sha256 } from "@/lib/tokens";
import { button, esc, layout, sendEmail } from "@/lib/email";
import { site } from "@/config/site";
import { asSummary, type SeeDoctor, type Summary, type Turn } from "@/lib/pove-call/util";
import { addFromCall, addFromCallForMember, memberNamed, onFileForMember, onFileForPatient } from "@/lib/meds/server";
import { CONDITIONS } from "@/lib/meds/formulary";
import { updateMemory } from "@/lib/pove-call/memory";
import { parseRx, type RxLine } from "./rx";
import { drName, mdcnText } from "./review-lines";
export { drName, mdcnText };

/**
 * Doctors review Pove's calls (SQL 43). No login: the admin adds a doctor's email, every finished
 * call becomes a case, and the cases go round the active doctors in turn. Each doctor gets an email
 * with a private link for that one case. A case not opened in time moves to the next doctor (its old
 * link stops working). From the link the doctor agrees or not, leaves a note and can write a
 * prescription. The patient sees who reviewed it, and Pove remembers it.
 * Everything here fails quietly before SQL 43 is run.
 */
const db = () => supabaseAdmin();

/** Hours a doctor has to open a case before it moves on. */
export const OPEN_WITHIN_H = { urgent: 1, normal: 3 };
/** Hours a doctor has to finish a case they opened before it moves on. */
export const FINISH_WITHIN_H = 12;
/** Days a link keeps working (to review, then to make changes). */
export const LINK_DAYS = 7;

export interface ReviewDoctor { id: string; name: string; email: string; mdcn: string; active: boolean; last_assigned_at: string | null; created_at: string; signature?: string | null; signature_updated_at?: string | null }
export type ReviewStatus = "waiting" | "sent" | "opened" | "reviewed";
export interface Review {
  id: string; call_id: string; user_id: string; doctor_id: string | null; tried: string[]; status: ReviewStatus; urgent: boolean;
  assigned_at: string | null; opened_at: string | null; reviewed_at: string | null; expires_at: string | null;
  agree: boolean | null; notes: string; prescription: string; rx: RxLine[]; edits: number; patient_told_at: string | null; created_at: string;
}
const COLS = "id, call_id, user_id, doctor_id, tried, status, urgent, assigned_at, opened_at, reviewed_at, expires_at, agree, notes, prescription, rx, edits, patient_told_at, created_at";

/** A short case number the doctor and admin can quote. */
export const caseRef = (id: string) => `C-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

/* ---------------------------------------------------------------- Doctors (admin) */

export async function listReviewDoctors(): Promise<ReviewDoctor[]> {
  const { data, error } = await db().from("review_doctors").select("*").order("created_at", { ascending: true });
  if (error) return [];
  return (data ?? []) as ReviewDoctor[];
}

export async function addReviewDoctor(input: { name: string; email: string; mdcn: string }) {
  const name = input.name.replace(/\s+/g, " ").trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  const mdcn = input.mdcn.replace(/\s+/g, " ").trim().slice(0, 40);
  if (name.length < 2) throw new Error("Enter the doctor's name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a real email address.");
  const { error } = await db().from("review_doctors").insert({ name, email, mdcn });
  if (error) throw new Error(error.code === "23505" ? "That email is already on the list." : /relation|does not exist/i.test(error.message) ? "Run SQL 43 first (doctor reviews)." : "Couldn't add the doctor.");
  const html = layout("You're on Poveon's doctor panel", `<p style="font-size:16px;line-height:24px">Hello ${esc(drName(name))},</p>
<p style="font-size:16px;line-height:24px">${esc(site.appName)} has added you to its doctor panel. When it's your turn, we'll email you a private link to review one of Pove's calls: the patient's age, sex, what they said and what Pove advised. No name, no login.</p>
<p style="font-size:16px;line-height:24px">From the link you can agree with the plan, leave a note for the patient and write a prescription. Each link is for you only, so please don't forward it.</p>`);
  await sendEmail(email, `You're on ${site.appName}'s doctor panel`, html, `${site.appName} has added you to its doctor panel. When it's your turn we'll email you a private link to review a call. No login needed.`);
}

export async function setReviewDoctorActive(id: string, active: boolean) {
  await db().from("review_doctors").update({ active }).eq("id", id);
}

/** A signature is a small PNG picture (data URL). Empty removes it. */
export const SIGNATURE_MAX = 300_000;
export function cleanSignature(v: string): string | null {
  const s = v.trim();
  if (!s) return null;
  if (!/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(s)) throw new Error("That signature could not be read. Try drawing it again.");
  if (s.length > SIGNATURE_MAX) throw new Error("That signature picture is too big. Try a smaller photo.");
  return s;
}
export async function setReviewDoctorSignature(id: string, signature: string | null) {
  const { error } = await db().from("review_doctors").update({ signature, signature_updated_at: signature ? new Date().toISOString() : null }).eq("id", id);
  if (error) throw new Error(/column|does not exist/i.test(error.message) ? "Run SQL 46 first, then try again." : "Could not save the signature.");
}

/** Signature as PNG bytes, for the prescription PDF. Null when none (or SQL 46 not run). */
export async function doctorSignaturePng(id: string | null): Promise<Uint8Array | null> {
  if (!id) return null;
  const { data, error } = await db().from("review_doctors").select("signature").eq("id", id).maybeSingle();
  const sig = !error && typeof data?.signature === "string" ? data.signature : "";
  const b64 = sig.startsWith("data:image/png;base64,") ? sig.slice(22) : "";
  return b64 ? new Uint8Array(Buffer.from(b64, "base64")) : null;
}

/* ---------------------------------------------------------------- Cases */

/** A finished call with a summary becomes a case and goes to the next doctor. Safe to call twice. */
export async function openReview(callId: string): Promise<void> {
  const { data: call } = await db().from("dr_pove_calls").select("id, user_id, urgent, see_doctor, summary, status").eq("id", callId).maybeSingle();
  if (!call || call.status !== "ended" || !asSummary(call.summary)) return;
  const urgent = Boolean(call.urgent) || call.see_doctor === "emergency" || call.see_doctor === "soon";
  const { data, error } = await db().from("call_reviews").upsert({ call_id: call.id, user_id: call.user_id, urgent }, { onConflict: "call_id", ignoreDuplicates: true }).select(COLS);
  if (error) { if (!/relation|does not exist/i.test(error.message)) console.error("[reviews] open", error.message); return; }
  const row = (data?.[0] ?? null) as Review | null;
  if (row && row.status === "waiting") await assign(row);
  await sweepReviews().catch(() => 0);
}

/** Give a case to the next active doctor (the one who got a case longest ago), with a new private link. */
async function assign(r: Review): Promise<boolean> {
  const doctors = (await listReviewDoctors()).filter((d) => d.active);
  if (!doctors.length) {
    if (r.status !== "waiting") await db().from("call_reviews").update({ status: "waiting", doctor_id: null, token_hash: null }).eq("id", r.id);
    return false;
  }
  // Everyone who had it already: start the round again rather than leave the patient waiting.
  let pool = doctors.filter((d) => !r.tried.includes(d.id) && d.id !== r.doctor_id);
  if (!pool.length) pool = doctors.filter((d) => d.id !== r.doctor_id);
  if (!pool.length) pool = doctors;
  pool.sort((a, b) => (a.last_assigned_at ?? "").localeCompare(b.last_assigned_at ?? ""));
  const doc = pool[0];
  const token = randomToken();
  const now = new Date().toISOString();
  const { error } = await db().from("call_reviews").update({
    doctor_id: doc.id, tried: [...new Set([...r.tried, doc.id])], token_hash: sha256(token), status: "sent",
    assigned_at: now, opened_at: null, expires_at: new Date(Date.now() + LINK_DAYS * 86_400_000).toISOString(),
  }).eq("id", r.id).eq("status", r.status);
  if (error) { console.error("[reviews] assign", error.message); return false; }
  await db().from("review_doctors").update({ last_assigned_at: now }).eq("id", doc.id);
  await emailNewCase(doc, r, token);
  return true;
}

/** Cases nobody opened (or finished) in time move to the next doctor; cases with no doctor yet get one. */
export async function sweepReviews(): Promise<number> {
  const { data, error } = await db().from("call_reviews").select(COLS).in("status", ["waiting", "sent", "opened"]).gte("created_at", hoursAgo(24 * 14)).order("urgent", { ascending: false }).order("created_at", { ascending: true }).limit(50);
  if (error || !data) return 0;
  let moved = 0;
  for (const r of data as Review[]) {
    const late = r.status === "waiting"
      || (r.status === "sent" && r.assigned_at && r.assigned_at < hoursAgo(r.urgent ? OPEN_WITHIN_H.urgent : OPEN_WITHIN_H.normal))
      || (r.status === "opened" && r.assigned_at && r.assigned_at < hoursAgo(FINISH_WITHIN_H));
    if (late && (await assign(r))) moved++;
  }
  return moved;
}

/** Admin: send a case to the next doctor now. */
export async function reassignReview(id: string): Promise<boolean> {
  const { data } = await db().from("call_reviews").select(COLS).eq("id", id).maybeSingle();
  if (!data || (data as Review).status === "reviewed") return false;
  return assign(data as Review);
}

/* ---------------------------------------------------------------- The doctor's link */

export interface CaseView {
  review: Review;
  doctor: ReviewDoctor;
  ref: string;
  forFamily: string | null;
  age: string;
  sex: string;
  call: { created_at: string; ended_at: string | null; see_doctor: SeeDoctor | null; summary: Summary; transcript: Turn[] };
  health: { allergies: string; conditions: string; medicines: string; pregnant: string | null };
  earlier: { when: string; headline: string; doctorNote: string | null }[];
  editable: boolean;
}

const yearsText = (months: number | null) => (months == null ? "Age not known" : months < 24 ? `${months} months old` : `${Math.floor(months / 12)} years old`);

/** Hide the patient's (and family's) names in what the doctor reads. */
export function redact(text: string, names: string[]): string {
  let out = text;
  for (const n of names) {
    for (const w of n.split(/\s+/).filter((x) => x.length >= 3)) out = out.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), "[name]");
  }
  return out;
}
function redactSummary(s: Summary, names: string[]): Summary {
  const r = (t: string) => redact(t, names);
  const rs = (xs?: string[]) => (xs ?? []).map(r);
  return {
    ...s, headline: r(s.headline), told_me: rs(s.told_me), may_be: rs(s.may_be), can_do: rs(s.can_do), warning_signs: rs(s.warning_signs), tests: rs(s.tests),
    see_doctor_reason: r(s.see_doctor_reason), questions_for_doctor: rs(s.questions_for_doctor), med_review: rs(s.med_review),
    plan: (s.plan ?? []).map((p) => ({ ...p, task: r(p.task), person: p.person ? "[name]" : undefined })),
    med_plan: s.med_plan ? { ...s.med_plan, person: s.med_plan.person ? "[name]" : "" } : undefined,
  };
}

async function byToken(token: string): Promise<Review | null> {
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(token)) return null;
  const { data } = await db().from("call_reviews").select(COLS).eq("token_hash", sha256(token)).maybeSingle();
  return (data as Review | null) ?? null;
}

/** What the doctor sees at their link. "gone" when the link is wrong, moved on or out of date. */
export async function caseForToken(token: string): Promise<CaseView | "gone" | "expired"> {
  const r = await byToken(token);
  if (!r || !r.doctor_id) return "gone";
  if (r.expires_at && r.expires_at < new Date().toISOString()) return "expired";
  const [{ data: doc }, { data: call }, { data: profile }] = await Promise.all([
    db().from("review_doctors").select("*").eq("id", r.doctor_id).maybeSingle(),
    db().from("dr_pove_calls").select("created_at, ended_at, see_doctor, summary, transcript").eq("id", r.call_id).maybeSingle(),
    db().from("profiles").select("full_name").eq("id", r.user_id).maybeSingle(),
  ]);
  const summary = asSummary(call?.summary);
  if (!doc || !call || !summary) return "gone";
  if (r.status === "sent") {
    await db().from("call_reviews").update({ status: "opened", opened_at: new Date().toISOString() }).eq("id", r.id).eq("status", "sent");
    r.status = "opened";
    r.opened_at = new Date().toISOString();
  }
  const forPerson = (summary.med_facts?.for_person ?? "").trim();
  const [onFile, member, earlier] = await Promise.all([
    forPerson ? onFileForMember(r.user_id, forPerson).catch(() => null) : onFileForPatient(r.user_id).catch(() => null),
    forPerson ? memberNamed(r.user_id, forPerson).catch(() => null) : Promise.resolve(null),
    earlierCases(r.user_id, r.call_id),
  ]);
  const names = [String(profile?.full_name ?? ""), forPerson, member?.name ?? "", ...(summary.new_people ?? []).map((p) => p.name)].filter(Boolean);
  const heard = summary.med_facts;
  const ageMonths = onFile?.ageMonths ?? (heard && heard.age_years >= 0 ? heard.age_years * 12 + Math.max(0, heard.age_months) : null);
  const sex = onFile?.sex ?? (heard && heard.sex !== "unknown" ? heard.sex : null);
  const list = (xs: string[] | undefined, none: boolean | undefined, heardXs: string[] = []) => {
    const all = [...new Set([...(xs ?? []), ...heardXs])];
    return all.length ? all.join(", ") : none ? "None (they said so)" : "Not recorded";
  };
  return {
    review: r, doctor: doc as ReviewDoctor, ref: caseRef(r.id),
    forFamily: forPerson ? (member ? "a family member" : "someone they look after") : null,
    age: yearsText(ageMonths), sex: sex ? sex[0].toUpperCase() + sex.slice(1) : "Sex not known",
    call: { created_at: call.created_at, ended_at: call.ended_at, see_doctor: call.see_doctor, summary: redactSummary(summary, names), transcript: ((call.transcript ?? []) as Turn[]).map((t) => ({ ...t, text: redact(t.text, names) })) },
    health: {
      allergies: list(onFile?.allergies, onFile?.noAllergies, heard?.allergies),
      conditions: list(onFile?.conditions?.map((c) => CONDITIONS[c]), onFile?.noConditions, heard?.conditions?.filter((c) => !(c in CONDITIONS))),
      medicines: list(onFile?.medicines, onFile?.noMedicines, heard?.medicines),
      pregnant: sex === "female" ? (onFile?.pregnant ?? (heard?.pregnant && heard.pregnant !== "not_asked" ? heard.pregnant : null) ?? "Not recorded") : null,
    },
    earlier: earlier.map((e) => ({ ...e, headline: redact(e.headline, names), doctorNote: e.doctorNote ? redact(e.doctorNote, names) : null })),
    editable: true,
  };
}

async function earlierCases(userId: string, callId: string) {
  const { data } = await db().from("dr_pove_calls").select("id, created_at, summary").eq("user_id", userId).eq("status", "ended").neq("id", callId).order("created_at", { ascending: false }).limit(4);
  const calls = (data ?? []).filter((c) => asSummary(c.summary)?.headline);
  const { data: revs } = calls.length ? await db().from("call_reviews").select("call_id, notes, status").in("call_id", calls.map((c) => c.id)) : { data: [] };
  return calls.map((c) => {
    const rv = (revs ?? []).find((x) => x.call_id === c.id && x.status === "reviewed");
    return { when: c.created_at, headline: asSummary(c.summary)!.headline, doctorNote: rv?.notes || null };
  });
}

/** The doctor's review: agree or not, a note for the patient, and a prescription. Can be changed until the link runs out. */
export async function submitReview(token: string, input: { agree: boolean; notes: string; prescription: string }): Promise<{ ok: true; first: boolean } | { ok: false; error: string }> {
  const r = await byToken(token);
  if (!r || !r.doctor_id) return { ok: false, error: "This link no longer works. The case may have moved to another doctor." };
  if (r.expires_at && r.expires_at < new Date().toISOString()) return { ok: false, error: "This link has expired." };
  const notes = input.notes.replace(/\r\n/g, "\n").trim().slice(0, 4000);
  const prescription = input.prescription.replace(/\r\n/g, "\n").split("\n").map((l) => l.trim()).filter(Boolean).join("\n").slice(0, 3000);
  if (!input.agree && notes.length < 5) return { ok: false, error: "Please say in your note what you'd change." };
  const rx = parseRx(prescription);
  const first = r.status !== "reviewed";
  const now = new Date().toISOString();
  const { error } = await db().from("call_reviews").update({
    status: "reviewed", agree: input.agree, notes, prescription, rx, reviewed_at: first ? now : r.reviewed_at, edits: first ? 0 : r.edits + 1,
    opened_at: r.opened_at ?? now,
  }).eq("id", r.id).eq("doctor_id", r.doctor_id);
  if (error) return { ok: false, error: "Couldn't save. Please try again." };
  const next: Review = { ...r, status: "reviewed", agree: input.agree, notes, prescription, rx, reviewed_at: first ? now : r.reviewed_at };
  after(async () => {
    const [{ data: doc }, { data: call }] = await Promise.all([
      db().from("review_doctors").select("*").eq("id", r.doctor_id!).maybeSingle(),
      db().from("dr_pove_calls").select("summary").eq("id", r.call_id).maybeSingle(),
    ]);
    if (doc) await emailDoctorConfirm(doc as ReviewDoctor, next, token, first).catch(() => undefined);
    if (doc) await emailPatient(doc as ReviewDoctor, next, first).catch(() => undefined);
    // Prescribed medicines go on the person's health details, so Pove and the safety checks know them.
    if (rx.length) {
      const meds = rx.map((l) => `${l.drug}${l.strength ? ` ${l.strength}` : ""}`.slice(0, 60));
      const forPerson = (asSummary(call?.summary)?.med_facts?.for_person ?? "").trim();
      const m = forPerson ? await memberNamed(r.user_id, forPerson).catch(() => null) : null;
      if (!forPerson) await addFromCall(r.user_id, { medicines: meds }).catch(() => []);
      else if (m) await addFromCallForMember(r.user_id, m.id, { medicines: meds }).catch(() => []);
    }
    await updateMemory(r.user_id, { force: true }).catch(() => null);
  });
  return { ok: true, first };
}

/* ---------------------------------------------------------------- Patient side */

export interface PatientReview { status: "pending" | "reviewed"; doctor: string | null; mdcn: string | null; agree: boolean | null; notes: string; rx: RxLine[]; reviewed_at: string | null; edited: boolean }

/** The review of one call, for the patient's call page. Null before SQL 43, or if no doctors are set up. */
export async function reviewForCall(userId: string, callId: string): Promise<PatientReview | null> {
  const { data, error } = await db().from("call_reviews").select(COLS).eq("user_id", userId).eq("call_id", callId).maybeSingle();
  if (error || !data) return null;
  const r = data as Review;
  if (r.status !== "reviewed") return r.status === "waiting" && !r.doctor_id ? null : { status: "pending", doctor: null, mdcn: null, agree: null, notes: "", rx: [], reviewed_at: null, edited: false };
  const { data: doc } = r.doctor_id ? await db().from("review_doctors").select("name, mdcn").eq("id", r.doctor_id).maybeSingle() : { data: null };
  return { status: "reviewed", doctor: doc ? drName(doc.name) : "A Poveon doctor", mdcn: doc?.mdcn ? mdcnText(doc.mdcn) : null, agree: r.agree, notes: r.notes, rx: Array.isArray(r.rx) ? r.rx : parseRx(r.prescription), reviewed_at: r.reviewed_at, edited: r.edits > 0 };
}

/* ---------------------------------------------------------------- Admin */

export interface AdminCase extends Review { email: string | null; doctor: string | null; headline: string; minutes: number | null }
export async function adminCases(limit = 80): Promise<AdminCase[]> {
  const { data, error } = await db().from("call_reviews").select(COLS).order("created_at", { ascending: false }).limit(limit);
  if (error || !data) return [];
  const rows = data as Review[];
  const [{ data: calls }, docs, { data: ppl }] = await Promise.all([
    db().from("dr_pove_calls").select("id, summary").in("id", rows.map((r) => r.call_id)),
    listReviewDoctors(),
    db().from("profiles").select("id, email").in("id", [...new Set(rows.map((r) => r.user_id))]),
  ]);
  return rows.map((r) => ({
    ...r,
    email: ppl?.find((p) => p.id === r.user_id)?.email ?? null,
    doctor: docs.find((d) => d.id === r.doctor_id)?.name ?? null,
    headline: asSummary(calls?.find((c) => c.id === r.call_id)?.summary)?.headline ?? "",
    minutes: r.reviewed_at && r.assigned_at ? Math.max(1, Math.round((new Date(r.reviewed_at).getTime() - new Date(r.assigned_at).getTime()) / 60_000)) : null,
  }));
}

/** Reviews each doctor finished this month and in all, for paying them. */
export async function doctorCounts(): Promise<Record<string, { month: number; all: number; avgMin: number | null }>> {
  const { data, error } = await db().from("call_reviews").select("doctor_id, reviewed_at, assigned_at").eq("status", "reviewed").not("doctor_id", "is", null).limit(5000);
  if (error || !data) return {};
  const monthStart = new Date(Date.now() + 3_600_000).toISOString().slice(0, 7); // Lagos is UTC+1
  const out: Record<string, { month: number; all: number; avgMin: number | null; sum: number; n: number }> = {};
  for (const r of data) {
    const o = (out[r.doctor_id!] ??= { month: 0, all: 0, avgMin: null, sum: 0, n: 0 });
    o.all++;
    if (r.reviewed_at && new Date(new Date(r.reviewed_at).getTime() + 3_600_000).toISOString().slice(0, 7) === monthStart) o.month++;
    if (r.reviewed_at && r.assigned_at) { o.sum += (new Date(r.reviewed_at).getTime() - new Date(r.assigned_at).getTime()) / 60_000; o.n++; }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { month: v.month, all: v.all, avgMin: v.n ? Math.round(v.sum / v.n) : null }]));
}

/* ---------------------------------------------------------------- Emails */

const p = (s: string) => `<p style="font-size:16px;line-height:24px;margin:0 0 12px">${s}</p>`;
const reviewUrl = (token: string) => `${site.siteUrl}/review/${token}`;

async function emailNewCase(doc: ReviewDoctor, r: Review, token: string) {
  const within = r.urgent ? OPEN_WITHIN_H.urgent : OPEN_WITHIN_H.normal;
  const subject = `${r.urgent ? "Urgent: " : ""}New case to review (${caseRef(r.id)})`;
  const html = layout(r.urgent ? "An urgent case to review" : "A new case to review", [
    p(`Hello ${esc(drName(doc.name))}, it's your turn to review one of Pove's calls.`),
    p(`Please open it within ${within} hour${within === 1 ? "" : "s"}, or it moves to the next doctor. No login: the link is for you only.`),
    `<p style="margin:20px 0">${button(reviewUrl(token), "Open the case")}</p>`,
    `<p style="font-size:13px;color:#5E706A;margin:0">Case ${caseRef(r.id)}. The link works for ${LINK_DAYS} days.</p>`,
  ].join(""));
  await sendEmail(doc.email, subject, html, `It's your turn to review a Pove call (case ${caseRef(r.id)}). Open it within ${within} hours: ${reviewUrl(token)}`);
}

async function emailDoctorConfirm(doc: ReviewDoctor, r: Review, token: string, first: boolean) {
  const rx = r.rx.length ? `<ul style="font-size:15px;line-height:22px;padding-left:18px;margin:0 0 12px">${r.rx.map((l) => `<li>${esc(l.raw)}</li>`).join("")}</ul>` : "";
  const what = r.rx.length ? "review and prescription" : "review";
  const html = layout(first ? `Your ${what} was sent` : `Your changes were sent`, [
    p(`Thank you, ${esc(drName(doc.name))}. We've sent your ${what} for case ${caseRef(r.id)} to the patient.`),
    p(`<b>Your decision:</b> ${r.agree ? "You agreed with Pove's plan." : "You changed Pove's plan."}`),
    r.notes ? p(`<b>Your note:</b><br>${esc(r.notes).replace(/\n/g, "<br>")}`) : "",
    rx ? p("<b>Your prescription:</b>") + rx : "",
    p(`You can make changes from the same link until it expires.`),
    `<p style="margin:20px 0">${button(reviewUrl(token), "Open the case")}</p>`,
  ].join(""));
  await sendEmail(doc.email, `${first ? "Sent" : "Updated"}: your ${what} for case ${caseRef(r.id)}`, html, `Thank you. We've sent your ${what} for case ${caseRef(r.id)} to the patient. ${r.rx.length ? `Prescription: ${r.rx.map((l) => l.raw).join("; ")}.` : ""}`);
}

async function emailPatient(doc: ReviewDoctor, r: Review, first: boolean) {
  const { data } = await db().auth.admin.getUserById(r.user_id);
  const email = data.user?.email;
  if (!email) return; // a guest without an email: they'll see it on the call page.
  const url = `${site.siteUrl}/account/dr-pove/${r.call_id}`;
  const who = `${drName(doc.name)}${doc.mdcn ? ` (${mdcnText(doc.mdcn)})` : ""}`;
  const html = layout(first ? "A doctor has reviewed your call" : "Your doctor updated their review", [
    p(`${esc(who)}, a licensed doctor on ${esc(site.appName)}'s panel, ${first ? "has reviewed" : "has updated their review of"} your call with Pove.`),
    p(r.agree ? "They agree with Pove's plan." : "They've changed part of the plan. Please read their note."),
    r.rx.length ? p(`They've written a prescription for you (${r.rx.length} medicine${r.rx.length === 1 ? "" : "s"}). Show it to a pharmacist.`) : "",
    `<p style="margin:20px 0">${button(url, "See the review")}</p>`,
  ].join(""));
  await sendEmail(email, first ? `${drName(doc.name)} reviewed your call` : `${drName(doc.name)} updated your review`, html, `${who} ${first ? "reviewed" : "updated their review of"} your call with Pove. See it here: ${url}`);
  if (first) await db().from("call_reviews").update({ patient_told_at: new Date().toISOString() }).eq("id", r.id);
}
