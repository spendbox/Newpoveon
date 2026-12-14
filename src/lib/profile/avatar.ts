import "server-only";
import { cleanProfileArt } from "@/components/profile-art";
import { supabaseAdmin } from "@/lib/supabase/server";

/** The illustration someone chose, or null (also before SQL 31 is run). */
export async function getAvatar(userId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin().from("profiles").select("avatar").eq("id", userId).maybeSingle();
  return error ? null : cleanProfileArt((data as { avatar?: unknown } | null)?.avatar);
}

export async function setAvatar(userId: string, art: unknown) {
  const v = cleanProfileArt(art);
  if (!v) throw new Error("Please pick one of the pictures.");
  const { error } = await supabaseAdmin().from("profiles").update({ avatar: v }).eq("id", userId);
  if (error) throw new Error("We couldn't save that yet. Please try again later.");
}
