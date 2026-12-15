"use server";
import { features } from "@/config/site";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { startConsultCheckout } from "@/lib/doctors/card";
import { leaveDoctor, patientLink, patientWrites, setShareHealth } from "@/lib/doctors/server";
import { supabaseAdmin } from "@/lib/supabase/server";

const text = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").slice(0, max);
async function me() {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/doctors");
  return u;
}

export async function sendAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const u = await me();
  const id = text(f, "link", 40);
  const link = await patientLink(u.id, id);
  if (!link) redirect("/account/doctors");
  const kindRaw = text(f, "kind", 12);
  const kind = kindRaw === "question" || kindRaw === "appointment" ? kindRaw : "complaint";
  const { data: p } = await supabaseAdmin().from("profiles").select("full_name").eq("id", u.id).maybeSingle();
  let q = "";
  try {
    const r = await patientWrites(link.doctor, link, (p?.full_name as string | null) || u.email?.split("@")[0] || "A patient", kind, text(f, "body"));
    if (r.urgent) q = "?urgent=1";
  } catch (e) { q = `?err=${encodeURIComponent((e as Error).message)}`; }
  revalidatePath(`/account/doctors/${id}`);
  redirect(`/account/doctors/${id}${q}`);
}

export async function shareAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const u = await me();
  const id = text(f, "link", 40);
  await setShareHealth(u.id, id, f.get("share") === "on");
  revalidatePath(`/account/doctors/${id}`);
}

export async function leaveAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const u = await me();
  await leaveDoctor(u.id, text(f, "link", 40));
  revalidatePath("/account/doctors");
  redirect("/account");
}


export async function payAction(f: FormData) {
  if (!features.doctors) throw new Error("The doctors area is switched off.");
  const u = await me();
  const id = text(f, "link", 40);
  const link = await patientLink(u.id, id);
  if (!link) redirect("/account/doctors");
  let url = "";
  try { url = await startConsultCheckout(link, { id: u.id, email: u.email ?? "" }, text(f, "reason")); }
  catch (e) { redirect(`/account/doctors/${id}?err=${encodeURIComponent((e as Error).message)}`); }
  redirect(url);
}
