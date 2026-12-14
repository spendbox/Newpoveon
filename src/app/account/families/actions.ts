"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { assignDependant, createFamily, deleteFamily, inviteToFamily, leaveFamily, removeFromFamily, revokeInvite, setFamilyIcon, setShareSummary } from "@/lib/families/server";

export type FormState = { error?: string; link?: string; emailed?: boolean; to?: string } | null;

async function me() {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/families");
  return u;
}
const text = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").slice(0, max);
const back = (id: string, err?: string) => redirect(`/account/families/${id}${err ? `?err=${encodeURIComponent(err)}` : ""}`);

export async function createFamilyAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await me();
  let id: string;
  try { id = await createFamily(u.id, text(f, "name", 60), text(f, "icon", 20)); } catch (e) { return { error: (e as Error).message }; }
  revalidatePath("/account/families");
  redirect(f.get("then") === "add" ? `/account/family?add=1&family=${id}` : `/account/families/${id}`);
}

export async function inviteAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await me();
  try {
    const email = text(f, "email", 120);
    const r = await inviteToFamily(u.id, text(f, "family", 40), email, text(f, "label", 40));
    revalidatePath(`/account/families/${text(f, "family", 40)}`);
    return { link: r.link, emailed: r.emailed, to: email.trim().toLowerCase() };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function revokeInviteAction(f: FormData) {
  const u = await me(); const fam = text(f, "family", 40);
  try { await revokeInvite(u.id, fam, text(f, "invite", 40)); } catch (e) { return back(fam, (e as Error).message); }
  revalidatePath(`/account/families/${fam}`);
}

export async function leaveFamilyAction(f: FormData) {
  const u = await me(); const fam = text(f, "family", 40);
  try { await leaveFamily(u.id, fam); } catch (e) { return back(fam, (e as Error).message); }
  revalidatePath("/account/families");
  redirect("/account/families");
}

export async function removeMemberAction(f: FormData) {
  const u = await me(); const fam = text(f, "family", 40);
  try { await removeFromFamily(u.id, fam, text(f, "user", 40)); } catch (e) { return back(fam, (e as Error).message); }
  revalidatePath(`/account/families/${fam}`);
}

export async function deleteFamilyAction(f: FormData) {
  const u = await me(); const fam = text(f, "family", 40);
  try { await deleteFamily(u.id, fam); } catch (e) { return back(fam, (e as Error).message); }
  revalidatePath("/account/families");
  redirect("/account/families");
}

export async function shareAction(f: FormData) {
  const u = await me(); const fam = text(f, "family", 40);
  await setShareSummary(u.id, fam, f.get("share") === "on");
  revalidatePath(`/account/families/${fam}`);
}

export async function assignAction(f: FormData) {
  const u = await me(); const fam = text(f, "family", 40);
  try { await assignDependant(u.id, text(f, "member", 40), f.get("remove") === "1" ? null : fam); } catch (e) { return back(fam, (e as Error).message); }
  revalidatePath(`/account/families/${fam}`);
}

export async function iconAction(f: FormData) {
  const u = await me(); const fam = text(f, "family", 40);
  await setFamilyIcon(u.id, fam, text(f, "icon", 20));
  revalidatePath(`/account/families/${fam}`);
  revalidatePath("/account");
}
