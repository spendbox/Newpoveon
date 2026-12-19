import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Pharmacy partners (SQL 44). Each pharmacy has a short code and its own QR code (poveon.com/p/<code>).
 * A scan is counted and remembered on the phone for 30 days, so the payment and Pove call that follow
 * are credited to that pharmacy.
 */
const db = () => supabaseAdmin();
export const PARTNER_COOKIE = "pv_partner";
export const VISITOR_COOKIE = "pv_vid";
export const PARTNER_DAYS = 30;

export type Partner = { id: string; code: string; name: string; area: string | null; contact_name: string | null; phone: string | null; active: boolean; created_at: string };
export type PartnerStats = { scans: number; people: number; scans30: number; payments: number; naira: number; calls: number };

export const isPartnerCode = (c: unknown): c is string => typeof c === "string" && /^[a-z0-9]{4,12}$/.test(c);

/** A short code that is easy to read aloud and type (no 0/o, 1/l/i). */
export function newCode(len = 6) {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(randomBytes(len), (b) => abc[b % abc.length]).join("");
}

export async function partnerByCode(code: string): Promise<Partner | null> {
  if (!isPartnerCode(code)) return null;
  const { data } = await db().from("partners").select("*").eq("code", code).maybeSingle();
  return (data as Partner | null) ?? null;
}

export async function partnerById(id: string): Promise<Partner | null> {
  const { data } = await db().from("partners").select("*").eq("id", id).maybeSingle();
  return (data as Partner | null) ?? null;
}

export async function listPartners(): Promise<Partner[]> {
  const { data, error } = await db().from("partners").select("*").order("created_at", { ascending: false });
  if (error) throw new Error("Pharmacies aren't set up yet. Has SQL 44 been run?");
  return (data ?? []) as Partner[];
}

export async function addPartner(p: { name: string; area: string; contact_name: string; phone: string }): Promise<Partner> {
  if (p.name.length < 2) throw new Error("Please enter the pharmacy's name.");
  for (let i = 0; i < 5; i++) {
    const { data, error } = await db().from("partners")
      .insert({ code: newCode(), name: p.name, area: p.area || null, contact_name: p.contact_name || null, phone: p.phone || null })
      .select("*").single();
    if (!error && data) return data as Partner;
    if (error && error.code !== "23505") throw new Error("Couldn't add the pharmacy. Has SQL 44 been run?");
  }
  throw new Error("Couldn't add the pharmacy. Please try again.");
}

export async function setPartnerActive(id: string, active: boolean) {
  await db().from("partners").update({ active }).eq("id", id);
}

/** Count a scan (called from the QR link). */
export async function recordScan(partnerId: string, visitor: string | null) {
  await db().from("partner_scans").insert({ partner_id: partnerId, visitor });
}

/** The pharmacy this phone scanned within the last 30 days, if it's still active. */
export async function partnerFromCookie(): Promise<string | null> {
  const code = (await cookies()).get(PARTNER_COOKIE)?.value;
  if (!isPartnerCode(code)) return null;
  const p = await partnerByCode(code).catch(() => null);
  return p?.active ? p.id : null;
}

/** Scans, people, payments and calls for each pharmacy. */
export async function partnerStats(): Promise<Record<string, PartnerStats>> {
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [scans, topups, calls] = await Promise.all([
    db().from("partner_scans").select("partner_id, visitor, created_at").limit(50000),
    db().from("pove_topups").select("partner_id, amount_kobo").eq("status", "paid").not("partner_id", "is", null).limit(50000),
    db().from("dr_pove_calls").select("partner_id").not("partner_id", "is", null).neq("status", "pending").limit(50000),
  ]);
  const out: Record<string, PartnerStats> = {};
  const get = (id: string) => (out[id] ??= { scans: 0, people: 0, scans30: 0, payments: 0, naira: 0, calls: 0 });
  const seen: Record<string, Set<string>> = {};
  for (const s of (scans.data ?? []) as { partner_id: string; visitor: string | null; created_at: string }[]) {
    const r = get(s.partner_id);
    r.scans++;
    if (s.created_at >= since) r.scans30++;
    (seen[s.partner_id] ??= new Set()).add(s.visitor ?? `scan-${r.scans}`);
  }
  for (const [id, set] of Object.entries(seen)) get(id).people = set.size;
  for (const t of (topups.data ?? []) as { partner_id: string; amount_kobo: number }[]) {
    const r = get(t.partner_id);
    r.payments++;
    r.naira += Math.round((t.amount_kobo ?? 0) / 100);
  }
  for (const c of (calls.data ?? []) as { partner_id: string }[]) get(c.partner_id).calls++;
  return out;
}
