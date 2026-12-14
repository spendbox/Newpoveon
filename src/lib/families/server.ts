import "server-only";
import { site } from "@/config/site";
import { sendEmail, esc, layout, button } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken, sha256 } from "@/lib/tokens";
import { AGREEMENT_VERSION } from "./agreement";
import { summaryFromElder, summaryFromResults, type PersonView } from "./summary";
import { cleanProfileArt } from "@/components/profile-art";
import { cleanIcon, cleanLabel, cleanName, emailOk, maskEmail, sameEmail, type FamilyIcon } from "./util";
export { cleanIcon, cleanLabel, cleanName, emailOk, maskEmail, sameEmail };

export const INVITE_DAYS = 14;
const TOKEN_OK = /^[A-Za-z0-9_-]{20,64}$/;
const ID_OK = /^[0-9a-f-]{36}$/i;

export interface Family { id: string; name: string; owner_id: string; created_at: string; icon: FamilyIcon }
export interface Membership { family_id: string; user_id: string; role: "owner" | "member"; label: string | null; share_summary: boolean; joined_at: string; agreed_at: string | null }
export interface Invite { id: string; family_id: string; email: string; label: string | null; status: string; expires_at: string; created_at: string }

const db = () => supabaseAdmin();

/** Families by id. Works before SQL 30 is run (no icon column yet): they just get the default icon. */
async function selectFamilies(ids: string[]): Promise<Family[]> {
  let r = await db().from("families").select("id, name, owner_id, created_at, icon").in("id", ids);
  if (r.error) r = (await db().from("families").select("id, name, owner_id, created_at").in("id", ids)) as typeof r;
  return ((r.data ?? []) as Omit<Family, "icon">[] & { icon?: string }[]).map((f) => ({ ...(f as Family), icon: cleanIcon((f as { icon?: unknown }).icon) }));
}

/** Families this account has joined. */
export async function myFamilies(userId: string): Promise<(Family & { role: "owner" | "member"; members: number })[]> {
  const { data: ms } = await db().from("family_memberships").select("family_id, role").eq("user_id", userId).eq("status", "joined");
  const ids = (ms ?? []).map((m) => m.family_id);
  if (!ids.length) return [];
  const [fams, { data: all }] = await Promise.all([
    selectFamilies(ids),
    db().from("family_memberships").select("family_id").in("family_id", ids).eq("status", "joined"),
  ]);
  const count = new Map<string, number>();
  for (const r of all ?? []) count.set(r.family_id, (count.get(r.family_id) ?? 0) + 1);
  return fams.map((f) => ({ ...f, role: ms!.find((m) => m.family_id === f.id)!.role as "owner" | "member", members: count.get(f.id) ?? 1 })).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function myMembership(userId: string, familyId: string): Promise<Membership | null> {
  if (!ID_OK.test(familyId)) return null;
  const { data } = await db().from("family_memberships").select("family_id, user_id, role, label, share_summary, joined_at, agreed_at").eq("family_id", familyId).eq("user_id", userId).eq("status", "joined").maybeSingle();
  return (data as Membership) ?? null;
}

export async function getFamily(familyId: string): Promise<Family | null> {
  if (!ID_OK.test(familyId)) return null;
  const f = await selectFamilies([familyId]);
  return f[0] ?? null;
}

export interface Person { user_id: string; avatar: string | null; name: string; role: "owner" | "member"; label: string | null; share_summary: boolean; joined_at: string }

/** Everyone who has joined, with a name to show (their full name, else the start of their email). */
export async function peopleIn(familyId: string): Promise<Person[]> {
  const { data: ms } = await db().from("family_memberships").select("user_id, role, label, share_summary, joined_at").eq("family_id", familyId).eq("status", "joined").order("joined_at");
  const ids = (ms ?? []).map((m) => m.user_id);
  let pr = ids.length ? await db().from("profiles").select("id, full_name, email, avatar").in("id", ids) : { data: [], error: null };
  if (pr.error) pr = (await db().from("profiles").select("id, full_name, email").in("id", ids)) as typeof pr;
  const profs = pr.data;
  const by = new Map((profs ?? []).map((p) => [p.id, p]));
  return (ms ?? []).map((m) => {
    const p = by.get(m.user_id);
    return { ...m, avatar: cleanProfileArt((p as { avatar?: unknown } | undefined)?.avatar), name: (p?.full_name as string | null)?.trim() || (p?.email as string | undefined)?.split("@")[0] || "Family member" } as Person;
  });
}

export async function displayName(userId: string): Promise<string> {
  const { data } = await db().from("profiles").select("full_name, email").eq("id", userId).maybeSingle();
  return (data?.full_name as string | null)?.trim() || (data?.email as string | undefined)?.split("@")[0] || "Someone";
}

export async function createFamily(userId: string, name: string, icon?: string): Promise<string> {
  const n = cleanName(name);
  if (n.length < 2) throw new Error("Give the family a name, like “The Okafors”.");
  const { count } = await db().from("families").select("id", { count: "exact", head: true }).eq("owner_id", userId);
  if ((count ?? 0) >= 5) throw new Error("You can create up to 5 families.");
  let { data, error } = await db().from("families").insert({ owner_id: userId, name: n, icon: cleanIcon(icon) }).select("id").single();
  if (error) ({ data, error } = await db().from("families").insert({ owner_id: userId, name: n }).select("id").single());
  if (error || !data) throw new Error("Couldn't create the family. Please try again.");
  const now = new Date().toISOString();
  await db().from("family_memberships").insert({ family_id: data.id, user_id: userId, role: "owner", agreed_at: now, agreement_version: AGREEMENT_VERSION, video_at: now });
  return data.id as string;
}

export async function pendingInvites(familyId: string): Promise<Invite[]> {
  const { data } = await db().from("family_invites").select("id, family_id, email, label, status, expires_at, created_at").eq("family_id", familyId).eq("status", "pending").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false });
  return (data ?? []) as Invite[];
}

/** Invitations sent to this email that are still open (so they show up after signing in). */
export async function invitesForEmail(email: string): Promise<{ id: string; family: string; by: string }[]> {
  const { data } = await db().from("family_invites").select("id, family_id, invited_by").ilike("email", email).eq("status", "pending").gt("expires_at", new Date().toISOString());
  const out: { id: string; family: string; by: string }[] = [];
  for (const i of data ?? []) {
    const f = await getFamily(i.family_id);
    if (f) out.push({ id: i.id, family: f.name, by: await displayName(i.invited_by) });
  }
  return out;
}

/** Sends an invitation (email and a link to copy). Only a member of the family may invite. */
export async function inviteToFamily(userId: string, familyId: string, email: string, label: string): Promise<{ link: string; emailed: boolean }> {
  const f = await getFamily(familyId);
  if (!f || !(await myMembership(userId, familyId))) throw new Error("You can only invite people to a family you belong to.");
  const to = email.trim().toLowerCase();
  if (!emailOk(to)) throw new Error("That email address doesn't look right.");
  const { data: open } = await db().from("family_invites").select("id").eq("family_id", familyId).eq("status", "pending").gt("expires_at", new Date().toISOString());
  if ((open?.length ?? 0) >= 20) throw new Error("There are already 20 open invitations. Cancel some first.");
  const token = randomToken(24);
  const { error } = await db().from("family_invites").insert({ family_id: familyId, invited_by: userId, email: to, label: cleanLabel(label) || null, token_hash: sha256(token), expires_at: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString() });
  if (error) throw new Error("Couldn't send the invitation. Please try again.");
  const link = `${site.siteUrl}/join/${token}`;
  const by = await displayName(userId);
  const html = layout(`Join ${f.name}`, `<p style="margin:0 0 12px;font-size:15px;color:#4A5D57">${esc(by)} invited you to join <b>${esc(f.name)}</b> on ${esc(site.appName)}, so you can look out for each other's health.</p>
<p style="margin:0 0 16px;font-size:15px;color:#4A5D57">First you'll confirm this is you, watch a one-minute video, and read what is shared. You can hide your summary or leave at any time.</p>
<p style="margin:0 0 16px">${button(link, "See the invitation")}</p>
<p style="margin:0;font-size:13px;color:#5E706A">The link works for ${INVITE_DAYS} days. If you weren't expecting this, you can ignore it.</p>`);
  const emailed = await sendEmail(to, `${by} invited you to join ${f.name}`, html, `${by} invited you to join ${f.name} on ${site.appName}. See the invitation: ${link}`);
  return { link, emailed };
}

export interface InviteView { id: string; family_id: string; family: string; by: string; email: string; label: string | null }

export async function inviteByToken(token: string): Promise<InviteView | null> {
  if (!TOKEN_OK.test(token)) return null;
  const { data } = await db().from("family_invites").select("id, family_id, invited_by, email, label, status, expires_at").eq("token_hash", sha256(token)).maybeSingle();
  if (!data || data.status !== "pending" || data.expires_at < new Date().toISOString()) return null;
  const f = await getFamily(data.family_id);
  if (!f) return null;
  return { id: data.id, family_id: data.family_id, family: f.name, by: await displayName(data.invited_by), email: data.email, label: data.label };
}


/** Joins the family. The signed-in email must be the one invited, and the video and agreement must have been done. */
export async function acceptInvite(token: string, user: { id: string; email?: string | null }, did: { watched: boolean; agreed: boolean }) {
  const inv = await inviteByToken(token);
  if (!inv) throw new Error("This invitation has expired. Ask for a new one.");
  if (!sameEmail(user.email, inv.email)) throw new Error(`This invitation was sent to ${maskEmail(inv.email)}. Please sign in with that email.`);
  if (!did.watched || !did.agreed) throw new Error("Please watch the video and agree to the terms first.");
  const now = new Date().toISOString();
  const { error } = await db().from("family_memberships").upsert(
    { family_id: inv.family_id, user_id: user.id, role: "member", status: "joined", label: inv.label, share_summary: true, video_at: now, agreed_at: now, agreement_version: AGREEMENT_VERSION, joined_at: now, left_at: null },
    { onConflict: "family_id,user_id" });
  if (error) throw new Error("Couldn't join. Please try again.");
  await db().from("family_invites").update({ status: "accepted", accepted_by: user.id, accepted_at: now }).eq("id", inv.id);
  return inv.family_id;
}

export async function revokeInvite(userId: string, familyId: string, inviteId: string) {
  if (!(await myMembership(userId, familyId)) || !ID_OK.test(inviteId)) throw new Error("Not allowed.");
  await db().from("family_invites").update({ status: "revoked" }).eq("id", inviteId).eq("family_id", familyId).eq("status", "pending");
}

/** Opting out: stop being part of the family. The creator can't leave without deleting it (or handing over). */
export async function leaveFamily(userId: string, familyId: string) {
  const m = await myMembership(userId, familyId);
  if (!m) return;
  if (m.role === "owner") {
    const others = (await peopleIn(familyId)).filter((p) => p.user_id !== userId);
    if (others.length) throw new Error("You created this family. Remove the others or delete the family first.");
    await db().from("families").delete().eq("id", familyId);
    return;
  }
  await db().from("family_memberships").update({ status: "left", left_at: new Date().toISOString(), share_summary: false }).eq("family_id", familyId).eq("user_id", userId);
}

export async function removeFromFamily(ownerId: string, familyId: string, userId: string) {
  const f = await getFamily(familyId);
  if (!f || f.owner_id !== ownerId || userId === ownerId) throw new Error("Only the person who created the family can remove someone.");
  await db().from("family_memberships").update({ status: "left", left_at: new Date().toISOString(), share_summary: false }).eq("family_id", familyId).eq("user_id", userId);
}

export async function deleteFamily(ownerId: string, familyId: string) {
  const f = await getFamily(familyId);
  if (!f || f.owner_id !== ownerId) throw new Error("Only the person who created the family can delete it.");
  await db().from("families").delete().eq("id", familyId);
}

export async function setShareSummary(userId: string, familyId: string, on: boolean) {
  await db().from("family_memberships").update({ share_summary: on }).eq("family_id", familyId).eq("user_id", userId).eq("status", "joined");
}

/** People you look after (children, parents) who are in this family. */
export async function dependantsIn(familyId: string): Promise<{ id: string; name: string; relation: string; owner_id: string }[]> {
  const { data } = await db().from("family_members").select("id, name, relation, owner_id").eq("family_id", familyId).order("created_at");
  return (data ?? []) as { id: string; name: string; relation: string; owner_id: string }[];
}

export async function assignDependant(ownerId: string, memberId: string, familyId: string | null) {
  if (!ID_OK.test(memberId)) throw new Error("Not allowed.");
  if (familyId && !(await myMembership(ownerId, familyId))) throw new Error("You can only add people to a family you belong to.");
  await db().from("family_members").update({ family_id: familyId }).eq("id", memberId).eq("owner_id", ownerId);
}

/**
 * What this viewer may see of the family: one row per joined person and per person they look after.
 * Hidden summaries come back with no areas at all. Worked out fresh each time, so it is always in sync.
 */
export async function familyView(familyId: string, viewerId: string, pre?: { people: Person[]; deps: Awaited<ReturnType<typeof dependantsIn>> }): Promise<PersonView[]> {
  const [people, deps] = pre ? [pre.people, pre.deps] : await Promise.all([peopleIn(familyId), dependantsIn(familyId)]);
  const hiddenBy = new Map(people.map((p) => [p.user_id, !p.share_summary]));
  const nameOf = new Map(people.map((p) => [p.user_id, p.name]));
  const out: PersonView[] = [];

  const ids = people.filter((p) => p.share_summary).map((p) => p.user_id);
  const shownDeps = deps.filter((d) => !hiddenBy.get(d.owner_id));
  const latest = new Map<string, { results: unknown; created_at: string }>();
  const entries = new Map<string, { result: unknown; created_at: string }>();
  const elders = new Map<string, { result: unknown; created_at: string }>();
  // Both lookups at once: fewer round trips, a faster page.
  await Promise.all([
    (async () => {
      if (!ids.length) return;
      const q = await db().from("screenings").select("user_id, results, created_at").in("user_id", ids).eq("paid", true).order("created_at", { ascending: false });
      const rows = q.error ? (await db().from("screenings").select("user_id, results, created_at").in("user_id", ids).order("created_at", { ascending: false })).data : q.data;
      for (const r of rows ?? []) if (r.user_id && !latest.has(r.user_id)) latest.set(r.user_id, r);
    })(),
    (async () => {
      if (!shownDeps.length) return;
      const { data } = await db().from("family_entries").select("member_id, kind, result, created_at").in("member_id", shownDeps.map((d) => d.id)).in("kind", ["adult", "elder"]).order("created_at", { ascending: false });
      for (const e of data ?? []) { const m = e.kind === "adult" ? entries : elders; if (!m.has(e.member_id)) m.set(e.member_id, e); }
    })(),
  ]);
  for (const p of people) {
    const hidden = !p.share_summary;
    const row = latest.get(p.user_id);
    out.push({ key: p.user_id, avatar: p.avatar, name: p.name, note: p.label, you: p.user_id === viewerId, hidden, areas: hidden || !row ? [] : summaryFromResults(row.results), checkedAt: hidden ? null : row?.created_at ?? null });
  }
  for (const d of deps) {
    const hidden = !!hiddenBy.get(d.owner_id);
    const e = entries.get(d.id);
    out.push({ key: d.id, name: d.name, note: `Looked after by ${nameOf.get(d.owner_id) ?? "a family member"}`, you: false, hidden, href: d.owner_id === viewerId ? `/account?p=${d.id}` : undefined, areas: hidden ? [] : [...(e ? summaryFromResults(e.result) : []), ...summaryFromElder(elders.get(d.id)?.result)], checkedAt: hidden ? null : e?.created_at ?? elders.get(d.id)?.created_at ?? null });
  }
  return out;
}

/** The creator picks the family's picture. */
export async function setFamilyIcon(ownerId: string, familyId: string, icon: string) {
  await db().from("families").update({ icon: cleanIcon(icon) }).eq("id", familyId).eq("owner_id", ownerId);
}
