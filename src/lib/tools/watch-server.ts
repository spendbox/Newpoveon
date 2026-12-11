import "server-only";
import { features, site } from "@/config/site";
import { lagosDay } from "@/lib/plan/engine";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken, sha256 } from "@/lib/tokens";
import { button, esc, layout, sendEmail } from "@/lib/email";
import { alerts, bpStatus, statusWord, sugarStatus, type SugarWhen, type WatchStatus } from "./watch";

export const INVITE_DAYS = 14;

export interface Watch { id: string; owner_id: string; name: string; relation: string; tracks: string[]; created_at: string }
export interface WatchMember { user_id: string; role: "owner" | "watcher"; name: string; alerts: boolean }
export interface WatchReading { id: string; kind: "bp" | "sugar"; sys: number | null; dia: number | null; pulse: number | null; sugar: number | null; sugar_when: SugarWhen | null; status: WatchStatus; added_by: string; created_at: string }

/** Plus = an active plan. When the tools paywall is off, everyone has it. */
export async function plusOpen(userId: string | null): Promise<boolean> {
  if (!features.toolsPaywall) return true;
  if (!userId) return false;
  const { data } = await supabaseAdmin().from("plans").select("status, paid_until").eq("user_id", userId).maybeSingle();
  return Boolean(data && data.status === "active" && data.paid_until && data.paid_until >= lagosDay());
}

/** Every watch this person belongs to, with members and the last 60 readings. */
export async function myWatches(userId: string) {
  const db = supabaseAdmin();
  const { data: rows } = await db.from("family_watch_members").select("watch_id").eq("user_id", userId);
  const ids = (rows ?? []).map((r) => r.watch_id as string);
  if (!ids.length) return [];
  const [{ data: watches }, { data: members }, { data: readings }] = await Promise.all([
    db.from("family_watches").select("id, owner_id, name, relation, tracks, created_at").in("id", ids).order("created_at"),
    db.from("family_watch_members").select("watch_id, user_id, role, name, alerts").in("watch_id", ids),
    db.from("family_watch_readings").select("id, watch_id, kind, sys, dia, pulse, sugar, sugar_when, status, added_by, created_at").in("watch_id", ids).order("created_at", { ascending: false }).limit(60 * ids.length),
  ]);
  return (watches ?? []).map((w) => ({
    ...(w as Watch),
    isOwner: w.owner_id === userId,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop watch_id
    members: (members ?? []).filter((m) => m.watch_id === w.id).map(({ watch_id: _, ...m }) => m as WatchMember),
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop watch_id
    readings: (readings ?? []).filter((r) => r.watch_id === w.id).slice(0, 60).map(({ watch_id: _, ...r }) => r as WatchReading),
  }));
}

export async function isMember(userId: string, watchId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(watchId)) return false;
  const { data } = await supabaseAdmin().from("family_watch_members").select("role").eq("watch_id", watchId).eq("user_id", userId).maybeSingle();
  return data?.role as "owner" | "watcher" | undefined;
}

export async function createWatch(userId: string, ownerName: string, name: string, relation: string, tracks: string[]) {
  const db = supabaseAdmin();
  const { data, error } = await db.from("family_watches").insert({ owner_id: userId, name, relation, tracks }).select("id").single();
  if (error || !data) throw new Error("create failed");
  await db.from("family_watch_members").insert({ watch_id: data.id, user_id: userId, role: "owner", name: ownerName });
  return data.id as string;
}

/** A new link. Only its fingerprint is stored, so making a new one turns the old one off. */
export async function newLink(watchId: string, which: "reading" | "invite") {
  const token = randomToken(24);
  const patch = which === "reading" ? { reading_token: sha256(token) } : { invite_token: sha256(token), invite_expires: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString() };
  await supabaseAdmin().from("family_watches").update(patch).eq("id", watchId);
  return `${site.siteUrl}/tools/family-watch/${which === "reading" ? "add" : "join"}/${token}`;
}

const tokenOk = (t: string) => /^[A-Za-z0-9_-]{20,64}$/.test(t);

export async function watchForReadingToken(token: string) {
  if (!tokenOk(token)) return null;
  const { data } = await supabaseAdmin().from("family_watches").select("id, owner_id, name, relation, tracks, created_at").eq("reading_token", sha256(token)).maybeSingle();
  return (data as Watch) ?? null;
}

export async function watchForInvite(token: string) {
  if (!tokenOk(token)) return null;
  const { data } = await supabaseAdmin().from("family_watches").select("id, owner_id, name, relation, tracks, created_at, invite_expires").eq("invite_token", sha256(token)).maybeSingle();
  if (!data || !data.invite_expires || data.invite_expires < new Date().toISOString()) return null;
  return data as Watch;
}

export async function joinWatch(watchId: string, userId: string, name: string) {
  await supabaseAdmin().from("family_watch_members").upsert({ watch_id: watchId, user_id: userId, role: "watcher", name }, { onConflict: "watch_id,user_id", ignoreDuplicates: true });
}

export interface NewReading { kind: "bp" | "sugar"; sys?: number; dia?: number; pulse?: number; sugar?: number; sugar_when?: SugarWhen }

/** Saves a reading, works out its status, and emails the family when it needs action. */
export async function addReading(watch: Pick<Watch, "id" | "name">, r: NewReading, addedBy: string) {
  const status = r.kind === "bp" ? bpStatus(r.sys!, r.dia!) : sugarStatus(r.sugar!, r.sugar_when ?? "random");
  const row = r.kind === "bp" ? { sys: r.sys, dia: r.dia, pulse: r.pulse ?? null } : { sugar: r.sugar, sugar_when: r.sugar_when ?? "random" };
  const { error } = await supabaseAdmin().from("family_watch_readings").insert({ watch_id: watch.id, kind: r.kind, ...row, status, added_by: addedBy });
  if (error) throw new Error("save failed");
  if (alerts(status)) await alertFamily(watch, r, status, addedBy);
  return status;
}

async function alertFamily(watch: Pick<Watch, "id" | "name">, r: NewReading, status: WatchStatus, addedBy: string) {
  const db = supabaseAdmin();
  const { data: members } = await db.from("family_watch_members").select("user_id").eq("watch_id", watch.id).eq("alerts", true);
  const emails = (await Promise.all((members ?? []).map(async (m) => (await db.auth.admin.getUserById(m.user_id)).data.user?.email))).filter(Boolean) as string[];
  if (!emails.length) return;
  const value = r.kind === "bp" ? `${r.sys}/${r.dia} mmHg` : `${r.sugar} mg/dL (${r.sugar_when ?? "random"})`;
  const word = statusWord(status, r.kind, r.kind === "bp" ? r.sys : r.sugar);
  const what = r.kind === "bp" ? "blood pressure" : "blood sugar";
  const urgentLine = status === "urgent"
    ? `Please call ${esc(watch.name)} now. If there is chest pain, a bad headache, weakness, confusion, trouble speaking, or they feel very unwell, call 112 or go to the nearest hospital.`
    : `Please check in with ${esc(watch.name)} today. If it stays high, they should see a doctor this week.`;
  const html = layout(`${watch.name}'s ${what}: ${word}`,
    `<p style="margin:0 0 8px;font-size:15px;color:#4A5D57">${esc(addedBy)} added a reading just now:</p>
<p style="margin:0 0 16px;font-size:30px;font-weight:700;background:${status === "urgent" ? "#FDE9E4" : "#FFF4DC"};color:${status === "urgent" ? "#9A2E14" : "#7A4A00"};border-radius:14px;padding:14px;text-align:center">${esc(value)}</p>
<p style="margin:0 0 16px;font-size:15px;line-height:22px">${urgentLine}</p>
${button(`${site.siteUrl}/tools/family-watch`, "See all readings")}`);
  // One email per person so addresses aren't shared.
  await Promise.all(emails.map((to) => sendEmail(to, `${watch.name}'s ${what} is ${word.toLowerCase()}`, html, `${addedBy} added ${watch.name}'s ${what}: ${value} (${word}). ${urgentLine.replace(/<[^>]+>/g, "")} ${site.siteUrl}/tools/family-watch`)));
}
