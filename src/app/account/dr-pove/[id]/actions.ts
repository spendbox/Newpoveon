"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callOf, retrySummary, savePersonFromCall } from "@/lib/pove-call/server";
import { currentCaller, currentUser } from "@/lib/supabase/server";

/** Save someone the call was about to My family (from the card on the call's summary). */
export async function savePersonAction(f: FormData) {
  const call = String(f.get("call") ?? "").slice(0, 40);
  const back = `/account/dr-pove/${call}`;
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  const index = Number(f.get("index"));
  let err = "";
  try {
    await savePersonFromCall(user.id, call, Number.isInteger(index) ? index : -1, {
      member: { name: String(f.get("name") ?? ""), relation: f.get("relation"), sex: f.get("sex"), dob: f.get("dob"), genotype: null },
      consent: f.get("consent") === "on",
      familyId: String(f.get("family") ?? "").slice(0, 40),
    });
  } catch (e) { err = (e as Error).message; }
  revalidatePath(back);
  redirect(err ? `${back}?person=${index}&perr=${encodeURIComponent(err)}#people` : `${back}#people`);
}

/** The summary couldn't be written when the call ended: write it now. */
export async function retrySummaryAction(f: FormData) {
  const id = String(f.get("call") ?? "").slice(0, 40);
  const back = String(f.get("back") ?? "") === "/talk" ? `/talk/${id}` : `/account/dr-pove/${id}`;
  const u = await currentCaller().catch(() => null);
  if (!u) redirect(`/login?next=${encodeURIComponent(back)}`);
  const call = await callOf(u.id, id);
  const ok = call ? await retrySummary(call).catch(() => false) : false;
  revalidatePath(back);
  redirect(ok ? back : `${back}?sumerr=1`);
}
