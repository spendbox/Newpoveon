import "server-only";
import { site } from "@/config/site";
import { button, esc, layout, sendEmail } from "@/lib/email";
import { cleanName, emailOk, sameEmail } from "@/lib/families/util";
import { summaryFromResults, type AreaStatus } from "@/lib/families/summary";
import { supabaseAdmin } from "@/lib/supabase/server";
import { accountFor } from "@/lib/check/payment";
import { randomToken, sha256 } from "@/lib/tokens";
import { cleanBody, cleanFee, DOCTOR_AGREEMENT_VERSION, looksUrgent } from "./util";

const db = () => supabaseAdmin();
const ID_OK = /^[0-9a-f-]{36}$/i;
const TOKEN_OK = /^[A-Za-z0-9_-]{20,64}$/;

export interface Doctor { user_id: string; name: string; licence_no: string | null; consult_fee: number | null; status: "active" | "paused"; created_at: string; slug: string | null; specialty: string | null; clinic: string | null; bio: string | null; accepting: boolean; fee_percent: number }
export const DOC_COLS = "user_id, name, licence_no, consult_fee, status, created_at, slug, specialty, clinic, bio, accepting, fee_percent";
export interface Link { id: string; doctor_id: string; patient_id: string | null; email: string; label: string | null; status: "invited" | "active" | "ended"; share_health: boolean; health_viewed_at: string | null; invited_at: string; accepted_at: string | null; expires_at: string | null }
export interface Msg { id: string; link_id: string; from_doctor: boolean; kind: string; assessment: string | null; body: string; urgent: boolean; read_at: string | null; created_at: string }

const LINK_COLS = "id, doctor_id, patient_id, email, label, status, share_health, health_viewed_at, invited_at, accepted_at, expires_at";
const MSG_COLS = "id, link_id, from_doctor, kind, assessment, body, urgent, read_at, created_at";

/* ---------------------------------------------------------------- Admin */

export async function listDoctors(): Promise<Doctor[]> {
  const { data } = await db().from("doctors").select(DOC_COLS).order("created_at");
  return (data ?? []) as Doctor[];
}
export async function emailOfUser(id: string): Promise<string> {
  const { data } = await db().from("profiles").select("email").eq("id", id).maybeSingle();
  return (data?.email as string | undefined) ?? "";
}

/** The admin adds a doctor by hand: an account for the email, a doctors row, and an email saying how to log in. */
export async function addDoctor(input: { name: string; email: string; licence: string; fee: string }) {
  const name = cleanName(input.name);
  const email = input.email.trim().toLowerCase();
  if (name.length < 2) throw new Error("Please enter the doctor's name.");
  if (!emailOk(email)) throw new Error("That email doesn't look right.");
  const account = await accountFor(email);
  const { error } = await db().from("doctors").upsert({ user_id: account.id, name, licence_no: input.licence.trim().slice(0, 40) || null, consult_fee: cleanFee(input.fee), status: "active" }, { onConflict: "user_id" });
  if (error) throw new Error("Couldn't save the doctor. Has SQL 32 been run?");
  const url = `${site.siteUrl}/doctors`;
  await sendEmail(email, "You're set up as a doctor on Poveon", layout("Welcome, " + esc(name), `<p>You've been added as a doctor on ${esc(site.appName)}. Log in to see your patients and invite new ones.</p>${button(url, "Open the doctors' page")}<p style="color:#667">Use this email address to log in. We'll send you a code.</p>`), `You've been added as a doctor on ${site.appName}. Log in at ${url} with this email.`).catch(() => false);
  return account.id;
}
export async function setDoctorStatus(userId: string, status: "active" | "paused") {
  await db().from("doctors").update({ status }).eq("user_id", userId);
}
export async function setDoctorFee(userId: string, fee: string) {
  await db().from("doctors").update({ consult_fee: cleanFee(fee) }).eq("user_id", userId);
}

/* ---------------------------------------------------------------- Doctor side */

export async function doctorFor(userId: string): Promise<Doctor | null> {
  const { data } = await db().from("doctors").select(DOC_COLS).eq("user_id", userId).eq("status", "active").maybeSingle();
  return (data as Doctor) ?? null;
}

export interface PatientRow extends Link { name: string; unread: number; urgent: boolean; lastAt: string | null; areas: AreaStatus[]; checked: boolean }

/** All of a doctor's patients, the ones who need them first. */
export async function patientsOf(doctorId: string): Promise<PatientRow[]> {
  const { data: links } = await db().from("doctor_patients").select(LINK_COLS).eq("doctor_id", doctorId).neq("status", "ended").order("invited_at", { ascending: false });
  const rows = (links ?? []) as Link[];
  if (!rows.length) return [];
  const ids = rows.map((l) => l.id);
  const pids = rows.filter((l) => l.patient_id).map((l) => l.patient_id as string);
  const [{ data: msgs }, { data: profs }, { data: shots }] = await Promise.all([
    db().from("doctor_messages").select("link_id, from_doctor, urgent, read_at, created_at").in("link_id", ids).order("created_at", { ascending: false }).limit(1000),
    pids.length ? db().from("profiles").select("id, full_name").in("id", pids) : Promise.resolve({ data: [] }),
    pids.length ? db().from("screenings").select("user_id, results, created_at").in("user_id", pids).eq("paid", true).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);
  const name = new Map((profs ?? []).map((p) => [p.id as string, (p.full_name as string | null)?.trim() || ""]));
  const latest = new Map<string, { results: unknown; created_at: string }>();
  for (const s of shots ?? []) if (s.user_id && !latest.has(s.user_id)) latest.set(s.user_id, s);
  const out = rows.map((l): PatientRow => {
    const m = (msgs ?? []).filter((x) => x.link_id === l.id);
    const unread = m.filter((x) => !x.from_doctor && !x.read_at);
    const shot = l.share_health && l.patient_id ? latest.get(l.patient_id) : undefined;
    return { ...l, name: l.label || name.get(l.patient_id ?? "") || l.email.split("@")[0], unread: unread.length, urgent: unread.some((x) => x.urgent), lastAt: m[0]?.created_at ?? null, areas: shot ? summaryFromResults(shot.results) : [], checked: !!shot };
  });
  const score = (p: PatientRow) => (p.urgent ? 0 : p.unread ? 1 : p.areas.some((a) => a.status === "act") ? 2 : p.areas.some((a) => a.status === "check") ? 3 : p.status === "invited" ? 5 : 4);
  return out.sort((a, b) => score(a) - score(b) || (b.lastAt ?? "").localeCompare(a.lastAt ?? ""));
}

export async function inviteDoctorPatient(doctor: Doctor, emailRaw: string, labelRaw: string): Promise<{ link: string; emailed: boolean }> {
  const email = emailRaw.trim().toLowerCase();
  if (!emailOk(email)) throw new Error("That email doesn't look right.");
  const label = cleanName(labelRaw) || null;
  const { data: open } = await db().from("doctor_patients").select("id, status").eq("doctor_id", doctor.user_id).ilike("email", email).neq("status", "ended").maybeSingle();
  if (open?.status === "active") throw new Error("This person is already your patient.");
  const token = randomToken(24);
  const expires = new Date(Date.now() + 14 * 86_400_000).toISOString();
  if (open) await db().from("doctor_patients").update({ token_hash: sha256(token), expires_at: expires, label }).eq("id", open.id);
  else {
    const { error } = await db().from("doctor_patients").insert({ doctor_id: doctor.user_id, email, label, token_hash: sha256(token), expires_at: expires });
    if (error) throw new Error("Couldn't invite them just now.");
  }
  const link = `${site.siteUrl}/d/${token}`;
  const emailed = await sendEmail(email, `Dr ${doctor.name} invited you to Poveon`, layout(`Dr ${esc(doctor.name)} invited you`, `<p>${esc(doctor.name)} would like to look after you on ${esc(site.appName)}. You can message your doctor, get notes and advice, and choose whether to share your health check. It's free, and you stay in control of your data.</p>${button(link, "See the invitation")}<p style="color:#667">The link works for 14 days. If you don't know this doctor, ignore this email.</p>`), `Dr ${doctor.name} invited you to ${site.appName}. Open: ${link}`).catch(() => false);
  return { link, emailed: !!emailed };
}

export async function cancelDoctorInvite(doctorId: string, linkId: string) {
  if (!ID_OK.test(linkId)) return;
  await db().from("doctor_patients").update({ status: "ended", token_hash: null, ended_at: new Date().toISOString() }).eq("id", linkId).eq("doctor_id", doctorId).eq("status", "invited");
}

export async function doctorLink(doctorId: string, linkId: string): Promise<Link | null> {
  if (!ID_OK.test(linkId)) return null;
  const { data } = await db().from("doctor_patients").select(LINK_COLS).eq("id", linkId).eq("doctor_id", doctorId).neq("status", "ended").maybeSingle();
  return (data as Link) ?? null;
}

export async function messagesOf(linkId: string): Promise<Msg[]> {
  const { data } = await db().from("doctor_messages").select(MSG_COLS).eq("link_id", linkId).order("created_at", { ascending: true }).limit(300);
  return (data ?? []) as Msg[];
}
export async function markRead(linkId: string, byDoctor: boolean) {
  await db().from("doctor_messages").update({ read_at: new Date().toISOString() }).eq("link_id", linkId).eq("from_doctor", !byDoctor).is("read_at", null);
}

/** What a patient chose to share, for the doctor. Every look is recorded so the patient can see it. */
export async function sharedHealth(link: Link) {
  if (!link.share_health || !link.patient_id || link.status !== "active") return null;
  const { data } = await db().from("screenings").select("results, created_at").eq("user_id", link.patient_id).eq("paid", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  await db().from("doctor_patients").update({ health_viewed_at: new Date().toISOString() }).eq("id", link.id);
  return data as { results: { cards?: { id: string; topic: string; status: "good" | "check" | "act"; value: string; summary: string }[] }; created_at: string };
}

export async function doctorWrites(doctor: Doctor, link: Link, input: { kind: "note" | "nudge" | "request"; body: string; assessment?: string }) {
  const body = cleanBody(input.body);
  if (!body) throw new Error("Please write something first.");
  const assessment = input.kind === "note" ? cleanBody(input.assessment, 300) || null : null;
  await db().from("doctor_messages").insert({ link_id: link.id, from_doctor: true, kind: input.kind, body, assessment });
  const url = `${site.siteUrl}/account/doctors/${link.id}`;
  if (link.patient_id) {
    const to = (await emailOfUser(link.patient_id)) || link.email;
    await sendEmail(to, `Dr ${doctor.name} sent you a message`, layout(`A message from Dr ${esc(doctor.name)}`, `<p>Dr ${esc(doctor.name)} wrote to you on ${esc(site.appName)}.</p>${button(url, "Read it")}`), `Dr ${doctor.name} wrote to you. Read it: ${url}`).catch(() => false);
  }
}

/* ---------------------------------------------------------------- Patient side */

export interface InviteView { link: Link; doctor: Doctor }

export async function inviteByToken(token: string): Promise<InviteView | null> {
  if (!TOKEN_OK.test(token)) return null;
  const { data } = await db().from("doctor_patients").select(LINK_COLS).eq("token_hash", sha256(token)).maybeSingle();
  const link = data as Link | null;
  if (!link || link.status !== "invited" || !link.expires_at || link.expires_at < new Date().toISOString()) return null;
  const { data: d } = await db().from("doctors").select(DOC_COLS).eq("user_id", link.doctor_id).eq("status", "active").maybeSingle();
  return d ? { link, doctor: d as Doctor } : null;
}

/** The patient joins: their signed-in email must be the one invited, and they must have agreed. */
export async function acceptDoctorInvite(token: string, user: { id: string; email?: string | null }, agreed: boolean): Promise<string> {
  const v = await inviteByToken(token);
  if (!v) throw new Error("This invitation has expired. Ask your doctor to send a new one.");
  if (!sameEmail(user.email, v.link.email)) throw new Error("Please sign in with the email this invitation was sent to.");
  if (!agreed) throw new Error("Please read and agree first.");
  await db().from("doctor_patients").update({ patient_id: user.id, status: "active", accepted_at: new Date().toISOString(), agreement_version: DOCTOR_AGREEMENT_VERSION, token_hash: null }).eq("id", v.link.id);
  return v.link.id;
}

export async function myDoctors(userId: string): Promise<(Link & { doctor: Doctor; unread: number })[]> {
  const { data } = await db().from("doctor_patients").select(LINK_COLS).eq("patient_id", userId).eq("status", "active").order("accepted_at");
  const links = (data ?? []) as Link[];
  if (!links.length) return [];
  const [{ data: docs }, { data: msgs }] = await Promise.all([
    db().from("doctors").select(DOC_COLS).in("user_id", links.map((l) => l.doctor_id)),
    db().from("doctor_messages").select("link_id").in("link_id", links.map((l) => l.id)).eq("from_doctor", true).is("read_at", null),
  ]);
  return links.flatMap((l) => {
    const doctor = (docs ?? []).find((d) => d.user_id === l.doctor_id) as Doctor | undefined;
    return doctor ? [{ ...l, doctor, unread: (msgs ?? []).filter((m) => m.link_id === l.id).length }] : [];
  });
}
export async function myDoctorCount(userId: string): Promise<number> {
  const { count } = await db().from("doctor_patients").select("id", { count: "exact", head: true }).eq("patient_id", userId).eq("status", "active");
  return count ?? 0;
}
export async function patientLink(userId: string, linkId: string): Promise<(Link & { doctor: Doctor }) | null> {
  if (!ID_OK.test(linkId)) return null;
  const { data } = await db().from("doctor_patients").select(LINK_COLS).eq("id", linkId).eq("patient_id", userId).eq("status", "active").maybeSingle();
  if (!data) return null;
  const { data: d } = await db().from("doctors").select(DOC_COLS).eq("user_id", (data as Link).doctor_id).maybeSingle();
  return d ? { ...(data as Link), doctor: d as Doctor } : null;
}
export async function invitesFor(email: string): Promise<{ doctor: string }[]> {
  const { data } = await db().from("doctor_patients").select("doctor_id").ilike("email", email).eq("status", "invited").gt("expires_at", new Date().toISOString());
  const ids = (data ?? []).map((r) => r.doctor_id as string);
  if (!ids.length) return [];
  const { data: d } = await db().from("doctors").select("name").in("user_id", ids);
  return (d ?? []).map((x) => ({ doctor: x.name as string }));
}

export async function patientWrites(doctor: Doctor, link: Link, patientName: string, kind: "complaint" | "question" | "appointment", textRaw: string) {
  const body = cleanBody(textRaw);
  if (!body) throw new Error("Please type something first.");
  const urgent = looksUrgent(body);
  await db().from("doctor_messages").insert({ link_id: link.id, from_doctor: false, kind, body, urgent });
  const to = await emailOfUser(doctor.user_id);
  const url = `${site.siteUrl}/doctors/patients/${link.id}`;
  if (to) await sendEmail(to, `${urgent ? "URGENT: " : ""}${patientName} wrote to you`, layout(`${esc(patientName)} wrote to you`, `<p>${esc(body.slice(0, 300))}${body.length > 300 ? "…" : ""}</p>${button(url, "Open the conversation")}`), `${patientName} wrote to you: ${body.slice(0, 300)} ${url}`).catch(() => false);
  return { urgent };
}

export async function setShareHealth(userId: string, linkId: string, on: boolean) {
  if (!ID_OK.test(linkId)) return;
  await db().from("doctor_patients").update({ share_health: on }).eq("id", linkId).eq("patient_id", userId).eq("status", "active");
}
export async function leaveDoctor(userId: string, linkId: string) {
  if (!ID_OK.test(linkId)) return;
  await db().from("doctor_patients").update({ status: "ended", share_health: false, ended_at: new Date().toISOString() }).eq("id", linkId).eq("patient_id", userId);
}
