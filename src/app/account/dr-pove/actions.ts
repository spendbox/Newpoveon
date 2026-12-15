"use server";
import { redirect } from "next/navigation";
import { startCall, tickPlan } from "@/lib/pove-call/server";
import { currentUser } from "@/lib/supabase/server";

export async function startCallAction(f: FormData) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/dr-pove");
  if (f.get("agree") !== "on") redirect(`/account/dr-pove?err=${encodeURIComponent("Please tick the box to say you understand.")}`);
  let url = "";
  try {
    const r = await startCall({ id: u.id, email: u.email ?? "" });
    url = r.url ?? `/account/dr-pove/${r.id}`;
  } catch (e) { redirect(`/account/dr-pove?err=${encodeURIComponent((e as Error).message)}`); }
  redirect(url);
}

/** Tick or untick one item of the plan from a call. */
export async function tickPlanAction(callId: string, key: string, on: boolean): Promise<boolean> {
  const u = await currentUser();
  if (!u) return false;
  return tickPlan(u.id, String(callId), String(key), !!on);
}
