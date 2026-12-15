import "server-only";
import { site } from "@/config/site";
import { button, esc, layout, sendEmail } from "@/lib/email";
import { initializeTransaction, verifyTransaction } from "@/lib/paystack";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken } from "@/lib/tokens";
import { DOC_COLS, emailOfUser, type Doctor, type Link } from "./server";
import { cleanBody, cleanFee, cleanLine, DOCTOR_AGREEMENT_VERSION, looksUrgent, platformShare, SLUG_OK, slugify } from "./util";

const db = () => supabaseAdmin();
const ID_OK = /^[0-9a-f-]{36}$/i;

/* ---------------------------------------------------------------- The card */

/** Give a doctor their card address the first time it's needed. */
export async function ensureSlug(d: Doctor): Promise<string> {
  if (d.slug) return d.slug;
  const base = slugify(d.name);
  for (let i = 0; i < 6; i++) {
    const slug = i === 0 ? base : `${base}-${randomToken(3).toLowerCase().replace(/[^a-z0-9]/g, "x").slice(0, 3)}`;
    const { error } = await db().from("doctors").update({ slug }).eq("user_id", d.user_id).is("slug", null);
    if (!error) return slug;
  }
  throw new Error("Couldn't make the card address. Has SQL 33 been run?");
}

export const cardUrl = (slug: string) => `${site.siteUrl}/dr/${slug}`;

export async function doctorBySlug(slugRaw: string): Promise<Doctor | null> {
  const slug = String(slugRaw).toLowerCase();
  if (!SLUG_OK.test(slug)) return null;
  const { data } = await db().from("doctors").select(DOC_COLS).eq("slug", slug).eq("status", "active").maybeSingle();
  return (data as Doctor) ?? null;
}

export async function saveProfile(userId: string, input: { specialty: string; clinic: string; bio: string; fee: string; accepting: boolean }) {
  const { error } = await db().from("doctors").update({
    specialty: cleanLine(input.specialty, 60) || null, clinic: cleanLine(input.clinic, 80) || null,
    bio: cleanBody(input.bio, 400) || null, consult_fee: cleanFee(input.fee), accepting: input.accepting,
  }).eq("user_id", userId);
  if (error) throw new Error("Couldn't save. Has SQL 33 been run?");
}
export async function setDoctorPercent(userId: string, percent: number) {
  await db().from("doctors").update({ fee_percent: Math.min(50, Math.max(0, Math.round(percent) || 0)) }).eq("user_id", userId);
}

/** A patient scans the card and joins: no email invitation needed. They must have agreed. */
export async function joinFromCard(slug: string, user: { id: string; email?: string | null }, agreed: boolean): Promise<string> {
  const doc = await doctorBySlug(slug);
  if (!doc) throw new Error("This doctor's card isn't available.");
  const email = (user.email ?? "").trim().toLowerCase();
  if (!email) throw new Error("Please sign in first.");
  if (doc.user_id === user.id) throw new Error("This is your own card.");
  const { data: existing } = await db().from("doctor_patients").select("id, status").eq("doctor_id", doc.user_id).ilike("email", email).neq("status", "ended").maybeSingle();
  if (existing?.status === "active") return existing.id as string;
  if (!doc.accepting) throw new Error(`Dr ${doc.name} isn't taking new patients right now.`);
  if (!agreed) throw new Error("Please read and agree first.");
  const row = { patient_id: user.id, status: "active", accepted_at: new Date().toISOString(), agreement_version: DOCTOR_AGREEMENT_VERSION, token_hash: null, expires_at: null };
  let id: string;
  if (existing) {
    await db().from("doctor_patients").update(row).eq("id", existing.id);
    id = existing.id as string;
  } else {
    const { data, error } = await db().from("doctor_patients").insert({ doctor_id: doc.user_id, email, ...row }).select("id").single();
    if (error || !data) throw new Error("Couldn't add you. Please try again.");
    id = data.id as string;
  }
  const to = await emailOfUser(doc.user_id);
  const url = `${site.siteUrl}/doctors/patients/${id}`;
  if (to) await sendEmail(to, "A new patient joined from your card", layout("A new patient joined you", `<p>${esc(email)} scanned your card and joined as your patient.</p>${button(url, "Open their page")}`), `${email} joined as your patient: ${url}`).catch(() => false);
  return id;
}

/** Has this person already joined this doctor? */
export async function linkWith(slug: string, userId: string): Promise<string | null> {
  const doc = await doctorBySlug(slug);
  if (!doc) return null;
  const { data } = await db().from("doctor_patients").select("id").eq("doctor_id", doc.user_id).eq("patient_id", userId).eq("status", "active").maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/* ---------------------------------------------------------------- Consultation payments */

export const isDoctorReference = (r: unknown): r is string => typeof r === "string" && /^DR-[A-Za-z0-9_-]{6,40}$/.test(r);

/** The patient pays the doctor's fee. The amount always comes from the doctor's saved fee, never the browser. */
export async function startConsultCheckout(link: Link & { doctor: Doctor }, patient: { id: string; email: string }, reasonRaw: string) {
  const reason = cleanBody(reasonRaw, 1500);
  if (!reason) throw new Error("Please tell the doctor briefly why you want to see them.");
  const fee = link.doctor.consult_fee;
  if (!fee) throw new Error("This doctor hasn't set a fee yet.");
  const amountKobo = fee * 100;
  const reference = `DR-${randomToken(9)}`;
  const { error } = await db().from("doctor_payments").insert({ link_id: link.id, doctor_id: link.doctor_id, patient_id: patient.id, reference, amount_kobo: amountKobo, fee_kobo: platformShare(amountKobo, link.doctor.fee_percent), reason });
  if (error) throw new Error("Couldn't start the payment. Has SQL 33 been run?");
  const tx = await initializeTransaction({
    email: patient.email, amountKobo, reference, callbackUrl: `${site.siteUrl}/account/doctors/${link.id}?paid=${reference}`,
    metadata: { purpose: "doctor", link_id: link.id, custom_fields: [{ display_name: "Product", variable_name: "product", value: `Consultation with Dr ${link.doctor.name}` }] },
  });
  return tx.authorization_url;
}

/** Confirm with Paystack, then tell the doctor. Safe to call twice: it only acts once. */
export async function confirmDoctorPayment(reference: string, source: "webhook" | "verify"): Promise<"paid" | "pending"> {
  if (!isDoctorReference(reference)) return "pending";
  const { data: pay } = await db().from("doctor_payments").select("id, link_id, doctor_id, amount_kobo, reason, status").eq("reference", reference).maybeSingle();
  if (!pay) return "pending";
  if (pay.status === "paid") return "paid";
  const tx = await verifyTransaction(reference);
  if (tx.status !== "success" || tx.amount !== pay.amount_kobo) return "pending";
  const { data: won } = await db().from("doctor_payments").update({ status: "paid", paid_at: tx.paid_at ?? new Date().toISOString() }).eq("id", pay.id).eq("status", "pending").select("id");
  if (!won?.length) return "paid"; // the other caller got there first
  const naira = (pay.amount_kobo / 100).toLocaleString("en-NG");
  const reason = String(pay.reason ?? "");
  const urgent = looksUrgent(reason);
  if (pay.link_id) await db().from("doctor_messages").insert({ link_id: pay.link_id, from_doctor: false, kind: "appointment", body: `Paid consultation request (₦${naira}). ${reason}`.slice(0, 3900), urgent });
  const to = await emailOfUser(pay.doctor_id as string);
  const url = `${site.siteUrl}/doctors/patients/${pay.link_id}`;
  if (to) await sendEmail(to, `${urgent ? "URGENT: " : ""}A patient paid for a consultation`, layout("A paid consultation request", `<p>A patient paid ₦${naira} and wrote:</p><p>${esc(reason.slice(0, 300))}</p>${button(url, "Open the conversation")}`), `A patient paid ₦${naira} for a consultation: ${url}`).catch(() => false);
  void source;
  return "paid";
}

export interface Earnings { count: number; gross: number; kept: number; net: number; paidOut: number; owed: number; recent: { id: string; amount: number; net: number; at: string; paidOut: boolean }[] }
const NAIRA = (k: number) => Math.round(k / 100);

export async function earningsOf(doctorId: string): Promise<Earnings> {
  const { data } = await db().from("doctor_payments").select("id, amount_kobo, fee_kobo, paid_at, paid_out_at").eq("doctor_id", doctorId).eq("status", "paid").order("paid_at", { ascending: false }).limit(500);
  const rows = data ?? [];
  const gross = rows.reduce((n, r) => n + r.amount_kobo, 0);
  const kept = rows.reduce((n, r) => n + r.fee_kobo, 0);
  const out = rows.filter((r) => r.paid_out_at).reduce((n, r) => n + r.amount_kobo - r.fee_kobo, 0);
  return {
    count: rows.length, gross: NAIRA(gross), kept: NAIRA(kept), net: NAIRA(gross - kept), paidOut: NAIRA(out), owed: NAIRA(gross - kept - out),
    recent: rows.slice(0, 20).map((r) => ({ id: r.id, amount: NAIRA(r.amount_kobo), net: NAIRA(r.amount_kobo - r.fee_kobo), at: r.paid_at as string, paidOut: !!r.paid_out_at })),
  };
}

/** Admin: what each doctor is owed, and a button to mark it paid out. */
export async function owedByDoctor(): Promise<Record<string, number>> {
  const { data } = await db().from("doctor_payments").select("doctor_id, amount_kobo, fee_kobo").eq("status", "paid").is("paid_out_at", null);
  const out: Record<string, number> = {};
  for (const r of data ?? []) out[r.doctor_id as string] = (out[r.doctor_id as string] ?? 0) + NAIRA(r.amount_kobo - r.fee_kobo);
  return out;
}
export async function markPaidOut(doctorId: string) {
  if (!ID_OK.test(doctorId)) return;
  await db().from("doctor_payments").update({ paid_out_at: new Date().toISOString() }).eq("doctor_id", doctorId).eq("status", "paid").is("paid_out_at", null);
}
