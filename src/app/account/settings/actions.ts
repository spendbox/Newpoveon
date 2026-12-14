"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { setAvatar } from "@/lib/profile/avatar";

export async function pictureAction(f: FormData) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account/settings");
  let err = "";
  try { await setAvatar(u.id, f.get("art")); } catch (e) { err = (e as Error).message; }
  revalidatePath("/account", "layout");
  redirect(`/account/settings${err ? `?err=${encodeURIComponent(err)}` : "?saved=1"}`);
}
