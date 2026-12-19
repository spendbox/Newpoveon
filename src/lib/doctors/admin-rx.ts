import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomBytes } from "node:crypto";
import { parseRx, type RxLine } from "./rx";
import { drName, mdcnText } from "./review-lines";

/**
 * Prescriptions written from the admin (SQL 45) for any patient, in the app or not. Each one names
 * the licensed doctor (from the review doctors list) who decided on it, and downloads as a PDF.
 */
const db = () => supabaseAdmin();

export interface AdminRx {
  id: string; ref: string; created_at: string; created_by: string | null;
  patient_name: string; patient_age: string | null; patient_sex: string | null; patient_weight: string | null;
  patient_phone: string | null; patient_email: string | null; patient_address: string | null;
  diagnosis: string; medicines: string; rx: RxLine[]; advice: string; follow_up: string;
  doctor_id: string | null; doctor_name: string; doctor_mdcn: string | null;
  emailed_at?: string | null; emailed_to?: string | null;
}

export type AdminRxInput = {
  patient_name: string; patient_age: string; patient_sex: string; patient_weight: string; patient_phone: string; patient_email: string; patient_address: string;
  diagnosis: string; medicines: string; advice: string; follow_up: string; doctor_id: string;
};

/** "RX-7K2M9Q": short, easy to read out over the phone. */
function newRef() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return `RX-${Array.from(randomBytes(6), (b) => abc[b % abc.length]).join("")}`;
}

export async function createAdminRx(input: AdminRxInput, by: string): Promise<AdminRx> {
  if (input.patient_name.length < 2) throw new Error("Please enter the patient's name.");
  const rx = parseRx(input.medicines);
  if (!rx.length) throw new Error("Please add at least one medicine (one per line).");
  const { data: doc } = await db().from("review_doctors").select("id, name, mdcn, active").eq("id", input.doctor_id).maybeSingle();
  if (!doc) throw new Error("Please choose the prescribing doctor. Add doctors on the Doctor reviews page.");
  if (!doc.mdcn?.trim()) throw new Error(`${drName(doc.name)} has no MDCN licence number on file. Add it on the Doctor reviews page first.`);
  const row = {
    patient_name: input.patient_name, patient_age: input.patient_age || null, patient_sex: input.patient_sex || null, patient_weight: input.patient_weight || null,
    patient_phone: input.patient_phone || null, patient_email: input.patient_email.toLowerCase() || null, patient_address: input.patient_address || null,
    diagnosis: input.diagnosis, medicines: input.medicines, rx, advice: input.advice, follow_up: input.follow_up,
    doctor_id: doc.id, doctor_name: drName(doc.name), doctor_mdcn: mdcnText(doc.mdcn), created_by: by,
  };
  for (let i = 0; i < 4; i++) {
    const { data, error } = await db().from("admin_prescriptions").insert({ ...row, ref: newRef() }).select("*").single();
    if (!error && data) return data as AdminRx;
    if (error && error.code !== "23505") throw new Error("Couldn't save the prescription. Has SQL 45 been run?");
  }
  throw new Error("Couldn't save the prescription. Please try again.");
}

export async function listAdminRx(limit = 50): Promise<AdminRx[]> {
  const { data, error } = await db().from("admin_prescriptions").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error("Prescriptions aren't set up yet. Has SQL 45 been run?");
  return ((data ?? []) as AdminRx[]).map(freshRx);
}

export async function getAdminRx(id: string): Promise<AdminRx | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db().from("admin_prescriptions").select("*").eq("id", id).maybeSingle();
  return data ? freshRx(data as AdminRx) : null;
}

export async function getAdminRxByRef(ref: string): Promise<AdminRx | null> {
  const r = ref.trim().toUpperCase();
  if (!/^RX-[A-Z0-9]{6}$/.test(r)) return null;
  const { data } = await db().from("admin_prescriptions").select("*").eq("ref", r).maybeSingle();
  return data ? freshRx(data as AdminRx) : null;
}

export async function markAdminRxEmailed(id: string, to: string) {
  await db().from("admin_prescriptions").update({ emailed_at: new Date().toISOString(), emailed_to: to, patient_email: to }).eq("id", id);
}

/** Read the medicines again with the current reader, so improvements reach prescriptions saved earlier. */
export function freshRx<T extends Pick<AdminRx, "medicines" | "rx">>(r: T): T {
  const rx = r.medicines?.trim() ? parseRx(r.medicines) : [];
  return rx.length ? { ...r, rx } : r;
}
