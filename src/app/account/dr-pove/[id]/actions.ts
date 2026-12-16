"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { savePersonFromCall } from "@/lib/pove-call/server";
import { currentUser } from "@/lib/supabase/server";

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
