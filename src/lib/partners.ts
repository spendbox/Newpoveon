import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { DEFAULT_BASE_FEE, DEFAULT_ORG_MAX_PRICE, DEFAULT_ORG_MIN_MARGIN, isOrgKind, priceProblem, type NetworkSettings, type OrgKind } from "@/lib/network";

/**
 * Organisations in the Poveon Network (SQL 44 for pharmacies, SQL 52 for every kind and their prices).
 * Pharmacy partners (SQL 44). Each pharmacy has a short code and its own QR code (poveon.com/p/<code>).
 * A scan is counted and remembered on the phone for 30 days, so the payment and Pove call that follow
 * are credited to that pharmacy.
 */
const db = () => supabaseAdmin();
export const PARTNER_COOKIE = "pv_partner";
export const VISITOR_COOKIE = "pv_vid";
export const PARTNER_DAYS = 30;

export type Partner = {
  id: string; code: string; name: string; area: string | null; contact_name: string | null; phone: string | null; active: boolean; created_at: string;
  // SQL 52 (absent before it is run)
  kind?: OrgKind; email?: string | null; country?: string; licence_no?: string | null; about?: string | null;
  minute_price?: number | null; paystack_subaccount?: string | null; bank_name?: string | null; account_last4?: string | null; account_name?: string | null;
};
export type PartnerStats = { scans: number; people: number; scans30: number; payments: number; naira: number; calls: number; customers: number; poveonNaira: number; orgNaira: number; owedNaira: number };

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

export type OrgInput = { name: string; kind: string; area: string; contact_name: string; phone: string; email: string; licence_no: string; about: string; minute_price: number | null };

const orgFields = (p: OrgInput) => ({
  kind: isOrgKind(p.kind) ? p.kind : "other", email: p.email || null, licence_no: p.licence_no || null, about: p.about || null, minute_price: p.minute_price,
});

export async function addPartner(p: OrgInput): Promise<Partner> {
  if (p.name.length < 2) throw new Error("Please enter the organisation's name.");
  const problem = priceProblem(p.minute_price, await networkSettings());
  if (problem) throw new Error(problem);
  for (let i = 0; i < 5; i++) {
    const base = { code: newCode(), name: p.name, area: p.area || null, contact_name: p.contact_name || null, phone: p.phone || null };
    const { data, error } = await db().from("partners").insert({ ...base, ...orgFields(p) }).select("*").single();
    if (!error && data) return data as Partner;
    if (error && error.code !== "23505") throw new Error("Couldn't add the organisation. Has SQL 52 been run?");
  }
  throw new Error("Couldn't add the organisation. Please try again.");
}

export async function updatePartner(id: string, p: OrgInput) {
  if (p.name.length < 2) throw new Error("Please enter the organisation's name.");
  const problem = priceProblem(p.minute_price, await networkSettings());
  if (problem) throw new Error(problem);
  const { error } = await db().from("partners").update({ name: p.name, area: p.area || null, contact_name: p.contact_name || null, phone: p.phone || null, ...orgFields(p) }).eq("id", id);
  if (error) throw new Error("Couldn't save. Has SQL 52 been run?");
}

/** Where an organisation's share is paid (its Paystack sub-account). */
export async function savePayout(id: string, p: { code: string; bankName: string | null; accountName: string | null; last4: string }) {
  const { error } = await db().from("partners").update({ paystack_subaccount: p.code, bank_name: p.bankName, account_name: p.accountName, account_last4: p.last4 }).eq("id", id);
  if (error) throw new Error("Couldn't save the account. Has SQL 52 been run?");
}

/* ---------------------------------------------------------------- Network settings */

/**
 * Poveon's base fee per minute, the least an organisation adds on top (its lowest price is the sum),
 * and the highest price it may charge. Defaults before SQL 52.
 */
export async function networkSettings(): Promise<NetworkSettings> {
  const { data, error } = await Promise.resolve().then(() => db().from("booking_settings").select("pove_base_fee, pove_org_min_margin, pove_org_max_price").eq("id", 1).maybeSingle())
    .catch(() => ({ data: null, error: true }));
  if (error || !data) return { baseFee: DEFAULT_BASE_FEE, minMargin: DEFAULT_ORG_MIN_MARGIN, maxPrice: DEFAULT_ORG_MAX_PRICE };
  return { baseFee: data.pove_base_fee ?? DEFAULT_BASE_FEE, minMargin: data.pove_org_min_margin ?? DEFAULT_ORG_MIN_MARGIN, maxPrice: data.pove_org_max_price ?? DEFAULT_ORG_MAX_PRICE };
}
export async function saveNetworkSettings(baseFee: number, minMargin: number, maxPrice: number) {
  const b = Math.round(baseFee), g = Math.round(minMargin), m = Math.round(maxPrice);
  if (!Number.isFinite(b) || b < 0 || b > 100000) throw new Error("Please enter the base fee in naira per minute.");
  if (!Number.isFinite(g) || g < 0 || g > 100000) throw new Error("Please enter the least an organisation adds, in naira per minute.");
  if (!Number.isFinite(m) || m < b + g || m > 100000) throw new Error(`The highest price must be at least the lowest price (₦${(b + g).toLocaleString("en-NG")}).`);
  const { error } = await db().from("booking_settings").update({ pove_base_fee: b, pove_org_min_margin: g, pove_org_max_price: m }).eq("id", 1);
  if (error) throw new Error("Couldn't save. Has SQL 52 been run?");
}

/* ---------------------------------------------------------------- Customers */

/** The organisation a customer belongs to (the first that brought them), if it's still active. */
export async function homeOrgOf(userId: string): Promise<Partner | null> {
  const { data } = await Promise.resolve().then(() => db().from("org_customers").select("partner_id").eq("user_id", userId).maybeSingle()).catch(() => ({ data: null }));
  if (!data?.partner_id) return null;
  const p = await partnerById(data.partner_id).catch(() => null);
  return p?.active ? p : null;
}
/** Link a customer to an organisation. The first one stays: later ones change nothing. */
export async function linkCustomer(userId: string, partnerId: string) {
  await Promise.resolve().then(() => db().from("org_customers").upsert({ user_id: userId, partner_id: partnerId }, { onConflict: "user_id", ignoreDuplicates: true })).catch(() => undefined);
}

/**
 * The organisation a purchase belongs to: the customer's own organisation if they have one, else the one
 * whose page they're on, else the one whose QR code this phone scanned in the last 30 days.
 */
export async function orgForBuyer(userId: string | null, pageCode?: string | null): Promise<Partner | null> {
  if (userId) { const home = await homeOrgOf(userId); if (home) return home; }
  if (pageCode) { const p = await partnerByCode(pageCode).catch(() => null); if (p?.active) return p; }
  const id = await partnerFromCookie();
  return id ? partnerById(id).catch(() => null) : null;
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
  const [scans, topupsNew, calls, customers] = await Promise.all([
    db().from("partner_scans").select("partner_id, visitor, created_at").limit(50000),
    db().from("pove_topups").select("partner_id, amount_kobo, base_fee_kobo, org_share_kobo, org_paid_direct").eq("status", "paid").not("partner_id", "is", null).limit(50000),
    db().from("dr_pove_calls").select("partner_id").not("partner_id", "is", null).neq("status", "pending").limit(50000),
    db().from("org_customers").select("partner_id").limit(50000),
  ]);
  // Before SQL 52 the split columns don't exist: read the payments without them.
  const topups = topupsNew.error ? await db().from("pove_topups").select("partner_id, amount_kobo").eq("status", "paid").not("partner_id", "is", null).limit(50000) : topupsNew;
  const out: Record<string, PartnerStats> = {};
  const get = (id: string) => (out[id] ??= { scans: 0, people: 0, scans30: 0, payments: 0, naira: 0, calls: 0, customers: 0, poveonNaira: 0, orgNaira: 0, owedNaira: 0 });
  const seen: Record<string, Set<string>> = {};
  for (const s of (scans.data ?? []) as { partner_id: string; visitor: string | null; created_at: string }[]) {
    const r = get(s.partner_id);
    r.scans++;
    if (s.created_at >= since) r.scans30++;
    (seen[s.partner_id] ??= new Set()).add(s.visitor ?? `scan-${r.scans}`);
  }
  for (const [id, set] of Object.entries(seen)) get(id).people = set.size;
  for (const t of (topups.data ?? []) as { partner_id: string; amount_kobo: number; base_fee_kobo?: number | null; org_share_kobo?: number | null; org_paid_direct?: boolean | null }[]) {
    const r = get(t.partner_id);
    r.payments++;
    r.naira += Math.round((t.amount_kobo ?? 0) / 100);
    // Older payments (before the network) were all Poveon's.
    const org = Math.round((t.org_share_kobo ?? 0) / 100);
    r.orgNaira += org;
    r.poveonNaira += t.base_fee_kobo != null ? Math.round(t.base_fee_kobo / 100) : Math.round((t.amount_kobo ?? 0) / 100);
    if (org > 0 && !t.org_paid_direct) r.owedNaira += org;
  }
  for (const c of (customers.data ?? []) as { partner_id: string }[]) get(c.partner_id).customers++;
  for (const c of (calls.data ?? []) as { partner_id: string }[]) get(c.partner_id).calls++;
  return out;
}
