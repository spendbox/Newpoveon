"use server";
import { features } from "@/config/site";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { saveProfile } from "@/lib/doctors/card";
import { cancelDoctorInvite, doctorFor, doctorLink, doctorWrites, inviteDoctorPatient, markRead } from "@/lib/doctors/server";

export type InviteState = { error?: string; link?: string; emailed?: boolean; to?: string } | null;
const text = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").slice(0, max);

async function me() {
  const u = await currentUser();
  if (!u) redirect("/doctors");
  const d = await doctorFor(u.id);
  if (!d) redirect("/doctors");
  return d;
}

export async function invitePatientAction(_: InviteState, f: FormData): Promise<InviteState> {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const d = await me();
  try {
    const email = text(f, "email", 120);
    const r = await inviteDoctorPatient(d, email, text(f, "label", 40));
    revalidatePath("/doctors");
    return { link: r.link, emailed: r.emailed, to: email.trim().toLowerCase() };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function cancelInviteAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const d = await me();
  await cancelDoctorInvite(d.user_id, text(f, "link", 40));
  revalidatePath("/doctors");
}

export async function writeAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const d = await me();
  const id = text(f, "link", 40);
  const link = await doctorLink(d.user_id, id);
  if (!link || link.status !== "active") redirect("/doctors");
  const kindRaw = text(f, "kind", 10);
  const kind = kindRaw === "nudge" || kindRaw === "request" ? kindRaw : "note";
  let err = "";
  try { await doctorWrites(d, link, { kind, body: text(f, "body"), assessment: text(f, "assessment", 300) }); } catch (e) { err = (e as Error).message; }
  revalidatePath(`/doctors/patients/${id}`);
  redirect(`/doctors/patients/${id}${err ? `?err=${encodeURIComponent(err)}` : ""}`);
}

export async function readAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const d = await me();
  const link = await doctorLink(d.user_id, text(f, "link", 40));
  if (link) await markRead(link.id, true);
  revalidatePath("/doctors");
}

export async function saveProfileAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const d = await me();
  let err = "";
  try { await saveProfile(d.user_id, { specialty: text(f, "specialty", 80), clinic: text(f, "clinic", 100), bio: text(f, "bio", 500), fee: text(f, "fee", 12), accepting: f.get("accepting") === "on" }); } catch (e) { err = (e as Error).message; }
  revalidatePath("/doctors", "layout");
  redirect(`/doctors/profile?${err ? `err=${encodeURIComponent(err)}` : "saved=1"}`);
}
