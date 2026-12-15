import "server-only";
import { site } from "@/config/site";
import { accountFor } from "@/lib/check/payment";
import { button, emailConfigured, esc, layout, sendEmail } from "@/lib/email";
import { initializeTransaction, verifyFor } from "@/lib/paystack";
import { lagosDay } from "@/lib/plan/engine";
import { loadPlanSettings } from "@/lib/plan/settings";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken } from "@/lib/tokens";
import { computeEntry } from "./entries";
import { cleanMember, consentText, ENTRY_KINDS, extendPaidUntil, isChild, type EntryKind, type EntryMode, type Member } from "./members";

/** A check started before having an account: who it's for, and what was answered. Kept until paid. */
export interface Draft { member: Omit<Member, "id">; kind: EntryKind; mode: EntryMode; data: unknown; more?: PendingEntry[] }

/** Answers filled in for someone already in My family, before their month was paid. Saved once paid. */
export interface PendingEntry { kind: EntryKind; mode: EntryMode; data: unknown }

/** Clean answers for a family member. Returns null if anything is wrong or the answers are incomplete. */
export function cleanEntry(input: unknown, member: Member): PendingEntry | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const kind = ENTRY_KINDS.includes(r.kind as EntryKind) ? (r.kind as EntryKind) : null;
  const mode: EntryMode = r.mode === "together" ? "together" : "proxy";
  if (!kind || !computeEntry(kind, r.data, member, mode)) return null;
  return { kind, mode, data: r.data };
}

/** One or several sets of answers ({ entries: [...] }, or a single one). Each kind at most once. */
export function cleanEntries(input: unknown, member: Member): PendingEntry[] | null {
  if (!input || typeof input !== "object") return null;
  const raw = (input as { entries?: unknown }).entries;
  const list: unknown[] = Array.isArray(raw) ? raw : [input];
  if (!list.length || list.length > ENTRY_KINDS.length) return null;
  const out: PendingEntry[] = [];
  for (const x of list) {
    const e = cleanEntry(x, member);
    if (!e || out.some((o) => o.kind === e.kind)) return null;
    out.push(e);
  }
  return out;
}

export const isFamilyReference = (r: unknown): r is string => typeof r === "string" && /^FM-[A-Za-z0-9_-]{6,40}$/.test(r);

/** Clean a draft from the browser. Returns null if anything is wrong or the answers are incomplete. */
export function cleanDraft(input: unknown): Draft | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const member = cleanMember(r.member);
  const kind = ENTRY_KINDS.includes(r.kind as EntryKind) ? (r.kind as EntryKind) : null;
  const mode: EntryMode = r.mode === "together" ? "together" : "proxy";
  if (!member || !kind) return null;
  if (!computeEntry(kind, r.data, { ...member, id: "draft" }, mode)) return null;
  // A child's full check: the other sections, filled in one after another, paid for once.
  let more: PendingEntry[] | undefined;
  if (r.more !== undefined) {
    more = cleanEntries({ entries: r.more }, { ...member, id: "draft" }) ?? undefined;
    if (!more || more.some((e) => e.kind === kind)) return null;
  }
  return { member, kind, mode, data: r.data, ...(more ? { more } : {}) };
}

async function start(p: { email: string; userId: string | null; memberId: string | null; pending: Draft | { entries: PendingEntry[] } | null; callbackUrl: string; label: string }) {
  const { familyPrice } = await loadPlanSettings();
  const reference = `FM-${randomToken(9)}`;
  const { error } = await supabaseAdmin().from("plan_purchases").insert({
    kind: "family", email: p.email, user_id: p.userId, family_member_id: p.memberId, pending: p.pending, reference, amount_kobo: familyPrice * 100,
  });
  if (error) throw error;
  const tx = await initializeTransaction({
    email: p.email, amountKobo: familyPrice * 100, reference, callbackUrl: p.callbackUrl,
    metadata: { purpose: "family", custom_fields: [{ display_name: "Product", variable_name: "product", value: `My family: ${p.label}, 1 month` }] },
  });
  return { authorizationUrl: tx.authorization_url, reference };
}

/** Pay for one month for someone already in My family. With answers filled in first, they're saved once paid. */
export function startMemberCheckout(owner: { id: string; email: string }, member: Pick<Member, "id" | "name">, entries: PendingEntry[] = []) {
  const back = `${site.siteUrl}/account/family/${member.id}${entries.length === 1 ? `/${entries[0].kind}` : ""}`;
  return start({ email: owner.email, userId: owner.id, memberId: member.id, pending: entries.length ? { entries } : null, callbackUrl: back, label: member.name });
}

/** Pay to save a check started on the public page. The account is made (or found) once paid. */
export function startDraftCheckout(email: string, userId: string | null, draft: Draft) {
  return start({ email, userId, memberId: null, pending: draft, callbackUrl: `${site.siteUrl}/family-check/done`, label: draft.member.name });
}

export type FamilyConfirm = { paid: false } | { paid: true; memberId: string | null; email: string | null; accountCreated: boolean };

/**
 * The ONE place a family payment takes effect (webhook and return pages both call this; safe twice).
 * Re-checks with Paystack, then adds a month for the member. For a check started without an account,
 * it also finds or creates the account, adds the family member and saves the check.
 */
export async function confirmFamilyPayment(reference: string, source: "webhook" | "verify"): Promise<FamilyConfirm> {
  const sb = supabaseAdmin();
  const { data: purchase } = await sb.from("plan_purchases").select("*").eq("reference", reference).eq("kind", "family").maybeSingle();
  if (!purchase) return { paid: false };
  const done = (): FamilyConfirm => ({ paid: true, memberId: purchase.family_member_id ?? null, email: purchase.email ?? null, accountCreated: false });
  if (purchase.status === "paid") return done();
  const tx = await verifyFor(reference, purchase.amount_kobo);
  await sb.from("payments").insert({ reference, source, status: tx.status, amount_kobo: tx.amount, currency: tx.currency, raw: { status: tx.status, amount: tx.amount, currency: tx.currency, paid_at: tx.paid_at, purpose: "family" } });
  if (tx.status !== "success" || tx.currency !== "NGN" || tx.amount < purchase.amount_kobo) return { paid: false };

  // Only one caller wins this update, so the month is added once.
  const { data: won } = await sb.from("plan_purchases").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", purchase.id).eq("status", "pending").select("id");
  if (!won?.length) {
    const { data: again } = await sb.from("plan_purchases").select("family_member_id, email").eq("id", purchase.id).maybeSingle();
    return { paid: true, memberId: again?.family_member_id ?? null, email: again?.email ?? null, accountCreated: false };
  }
  const today = lagosDay();

  if (purchase.family_member_id) {
    const { data: m } = await sb.from("family_members").select("*").eq("id", purchase.family_member_id).maybeSingle();
    if (m) {
      await sb.from("family_members").update({ paid_until: extendPaidUntil(m.paid_until, today), updated_at: new Date().toISOString() }).eq("id", purchase.family_member_id);
      // Answers filled in before paying: save them now.
      const member = m as Member;
      for (const e of (purchase.pending ? cleanEntries(purchase.pending, member) : null) ?? []) {
        const c = computeEntry(e.kind, e.data, member, e.mode);
        if (c) await sb.from("family_entries").insert({ member_id: member.id, owner_id: m.owner_id, kind: e.kind, mode: e.mode, data: c.data, result: c.result });
      }
      if (purchase.pending) await sb.from("plan_purchases").update({ pending: null }).eq("id", purchase.id);
    }
    return done();
  }

  const draft = cleanDraft(purchase.pending);
  if (!draft || !purchase.email) return done();
  const account = purchase.user_id ? { id: purchase.user_id as string, created: false } : await accountFor(purchase.email);
  const { data: member, error } = await sb.from("family_members").insert({
    ...draft.member, owner_id: account.id, consent: consentText(draft.member.name, isChild(draft.member.dob)), consent_at: purchase.created_at, paid_until: extendPaidUntil(null, today),
  }).select("id").single();
  if (error || !member) throw error ?? new Error("Couldn't add the family member");
  for (const e of [{ kind: draft.kind, mode: draft.mode, data: draft.data }, ...(draft.more ?? [])]) {
    const c = computeEntry(e.kind, e.data, { ...draft.member, id: member.id }, e.mode);
    if (c) await sb.from("family_entries").insert({ member_id: member.id, owner_id: account.id, kind: e.kind, mode: e.mode, data: c.data, result: c.result });
  }
  await sb.from("plan_purchases").update({ user_id: account.id, family_member_id: member.id, pending: null }).eq("id", purchase.id);

  if (emailConfigured()) {
    const n = draft.member.name;
    const html = layout(`${n} is in your family on ${site.appName}`, `<p style="margin:0 0 16px;font-size:15px;color:#4A5D57">${esc(n)}'s results are saved in your account, under My family. Log in with this email to see them, and to add growth, vaccines or more checks over the month.</p>${button(`${site.siteUrl}/account/family/${member.id}`, `See ${n}'s results`)}`);
    await sendEmail(purchase.email, `${n}'s results are saved`, html, `${n}'s results are saved in your ${site.appName} account, under My family: ${site.siteUrl}/account/family/${member.id}`);
  }
  return { paid: true, memberId: member.id, email: purchase.email, accountCreated: account.created };
}
