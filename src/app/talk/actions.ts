"use server";
import { redirect } from "next/navigation";
import { startCall, startChat } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";

/** A guest starts a call with the minutes they paid for. */
export async function startGuestCallAction(f: FormData) {
  const u = await currentCaller().catch(() => null);
  if (!u) redirect("/#start");
  if (!u.is_anonymous) redirect("/account/dr-pove");
  if (f.get("agree") !== "on") redirect(`/talk?err=${encodeURIComponent("Please tick the box to say you understand.")}`);
  let url = "";
  try {
    const r = await startCall({ id: u.id, email: "", guest: true });
    url = r.needTime ? "/talk?need=1#add" : `/talk/${r.id}`;
  } catch (e) { redirect(`/talk?err=${encodeURIComponent((e as Error).message)}`); }
  redirect(url);
}

/** A guest starts a text chat with the minutes they paid for. */
export async function startGuestChatAction(f: FormData) {
  const u = await currentCaller().catch(() => null);
  if (!u) redirect("/#start");
  if (!u.is_anonymous) redirect("/account/dr-pove");
  if (f.get("agree") !== "on") redirect(`/talk?err=${encodeURIComponent("Please tick the box to say you understand.")}`);
  let url = "";
  try {
    const r = await startChat({ id: u.id, guest: true });
    url = r.needTime ? "/talk?need=chat#add" : `/talk/${r.id}`;
  } catch (e) { redirect(`/talk?err=${encodeURIComponent((e as Error).message)}`); }
  redirect(url);
}
