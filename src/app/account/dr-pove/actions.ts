"use server";
import { redirect } from "next/navigation";
import { deleteCalls, startCall, startChat, startTopup } from "@/lib/pove-call/server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/supabase/server";

export async function startCallAction(f: FormData) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/dr-pove");
  if (f.get("agree") !== "on") redirect(`/account/dr-pove?err=${encodeURIComponent("Please tick the box to say you understand.")}`);
  let url = "";
  try {
    const r = await startCall({ id: u.id, email: u.email ?? "" });
    url = r.needTime ? "/account/dr-pove?need=1#add" : r.url ?? `/account/dr-pove/${r.id}`;
  } catch (e) { redirect(`/account/dr-pove?err=${encodeURIComponent((e as Error).message)}`); }
  redirect(url);
}

/** Start a text chat: it uses the admin's minutes per chat. */
export async function startChatAction(f: FormData) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/dr-pove");
  if (f.get("agree") !== "on") redirect(`/account/dr-pove?err=${encodeURIComponent("Please tick the box to say you understand.")}`);
  let url = "";
  try {
    const r = await startChat({ id: u.id });
    url = r.needTime ? "/account/dr-pove?need=chat#add" : `/account/dr-pove/${r.id}`;
  } catch (e) { redirect(`/account/dr-pove?err=${encodeURIComponent((e as Error).message)}`); }
  redirect(url);
}

/** Buy minutes for calls (5 to 60). */
export async function topupAction(f: FormData) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/dr-pove");
  let url = "";
  try { url = await startTopup({ id: u.id, email: u.email ?? "" }, Number(f.get("minutes"))); } catch (e) { redirect(`/account/dr-pove?err=${encodeURIComponent((e as Error).message)}#add`); }
  redirect(url);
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
