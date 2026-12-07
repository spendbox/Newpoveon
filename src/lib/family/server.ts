import "server-only";
import { isActive, loadPlan } from "@/lib/plan/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken, sha256 } from "@/lib/tokens";
import type { EntryKind, EntryMode, Member } from "./members";

const MEMBER_COLS = "id, name, relation, dob, sex, genotype, created_at";
export const INVITE_DAYS = 14;

export interface Entry { id: string; member_id: string; kind: EntryKind; mode: EntryMode; data: Record<string, unknown>; result: Record<string, unknown> | null; created_at: string }

/** Adding people and running checks come with an active plan. Looking at what's saved is always allowed. */
export async function hasActivePlan(userId: string) {
  return isActive((await loadPlan(userId).catch(() => null))?.plan);
}

export async function listMembers(ownerId: string): Promise<Member[]> {
  const { data } = await supabaseAdmin().from("family_members").select(MEMBER_COLS).eq("owner_id", ownerId).order("created_at");
  return (data ?? []) as Member[];
}

export async function getMember(ownerId: string, id: string): Promise<Member | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabaseAdmin().from("family_members").select(MEMBER_COLS).eq("owner_id", ownerId).eq("id", id).maybeSingle();
  return (data as Member) ?? null;
}

export async function listEntries(ownerId: string, memberId: string, kind?: EntryKind, limit = 50): Promise<Entry[]> {
  let q = supabaseAdmin().from("family_entries").select("id, member_id, kind, mode, data, result, created_at").eq("owner_id", ownerId).eq("member_id", memberId);
  if (kind) q = q.eq("kind", kind);
  const { data } = await q.order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as Entry[];
}

/** The latest entry of each kind, for the member's page. */
export async function latestByKind(ownerId: string, memberId: string): Promise<Partial<Record<EntryKind, Entry>>> {
  const all = await listEntries(ownerId, memberId, undefined, 200);
  const out: Partial<Record<EntryKind, Entry>> = {};
  for (const e of all) if (!out[e.kind]) out[e.kind] = e;
  return out;
}

/** A fresh private link for a grown-up member. Only a fingerprint of the link is stored. */
export async function createInvite(ownerId: string, memberId: string): Promise<string | null> {
  const token = randomToken(24);
  const expires = new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString();
  const { data } = await supabaseAdmin().from("family_members")
    .update({ invite_token: sha256(token), invite_expires: expires, updated_at: new Date().toISOString() })
    .eq("owner_id", ownerId).eq("id", memberId).select("id");
  return data?.length ? token : null;
}

/** Look up who a link is for. Returns nothing when the link is wrong, used or expired. */
export async function memberForInvite(token: string): Promise<(Member & { owner_id: string }) | null> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const { data } = await supabaseAdmin().from("family_members").select(`${MEMBER_COLS}, owner_id, invite_expires`).eq("invite_token", sha256(token)).maybeSingle();
  if (!data || !data.invite_expires || data.invite_expires < new Date().toISOString()) return null;
  return data as Member & { owner_id: string };
}

export async function spendInvite(memberId: string, token: string) {
  const { data } = await supabaseAdmin().from("family_members")
    .update({ invite_token: null, invite_expires: null, updated_at: new Date().toISOString() })
    .eq("id", memberId).eq("invite_token", sha256(token)).select("id");
  return Boolean(data?.length);
}
