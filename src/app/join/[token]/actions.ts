"use server";
import { currentUser } from "@/lib/supabase/server";
import { acceptInvite } from "@/lib/families/server";

/** Joins the family from an invitation. Returns the family to open, or what went wrong. */
export async function joinAction(token: string, watched: boolean, agreed: boolean): Promise<{ familyId?: string; error?: string }> {
  const u = await currentUser();
  if (!u) return { error: "Please sign in first." };
  try { return { familyId: await acceptInvite(String(token).slice(0, 80), { id: u.id, email: u.email }, { watched: watched === true, agreed: agreed === true }) }; }
  catch (e) { return { error: (e as Error).message }; }
}
