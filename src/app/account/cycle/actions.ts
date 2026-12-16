"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { logPeriod, removePeriod } from "@/lib/meds/server";

async function me() {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/cycle");
  return u;
}

export async function logPeriodAction(f: FormData) {
  const u = await me();
  let err = "";
  try { await logPeriod(u.id, String(f.get("start") ?? ""), String(f.get("end") ?? "") || null); } catch (e) { err = (e as Error).message; }
  revalidatePath("/account/cycle");
  redirect(`/account/cycle${err ? `?err=${encodeURIComponent(err)}` : "?saved=1"}`);
}

export async function removePeriodAction(f: FormData) {
  const u = await me();
  await removePeriod(u.id, String(f.get("start") ?? ""));
  revalidatePath("/account/cycle");
  redirect("/account/cycle");
}
