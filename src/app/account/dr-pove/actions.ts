"use server";
import { redirect } from "next/navigation";
import { deleteCalls, resumeCall, startCall } from "@/lib/pove-call/server";
import { revalidatePath } from "next/cache";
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

/** Carry on a call that stopped early, free. */
export async function resumeCallAction(f: FormData) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/dr-pove");
  const id = String(f.get("id") ?? "");
  const ok = await resumeCall(u.id, id).catch(() => false);
  if (!ok) redirect(`/account/dr-pove?err=${encodeURIComponent("That call can't be continued any more. You can start a new one.")}`);
  revalidatePath("/account");
  redirect(`/account/dr-pove/${id}`);
}

/** Delete one past call, or all of them. */
export async function deleteCallsAction(which: string | "all"): Promise<{ ok: boolean; error?: string }> {
  const u = await currentUser();
  if (!u) return { ok: false, error: "Please log in again." };
  try { await deleteCalls(u.id, which === "all" ? "all" : [String(which)]); } catch (e) { return { ok: false, error: (e as Error).message }; }
  revalidatePath("/account/dr-pove");
  revalidatePath("/account");
  return { ok: true };
}
