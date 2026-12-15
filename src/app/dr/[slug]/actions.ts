"use server";
import { joinFromCard } from "@/lib/doctors/card";
import { currentUser } from "@/lib/supabase/server";

export async function joinCardAction(slug: string, agreed: boolean): Promise<{ linkId?: string; error?: string }> {
  const u = await currentUser();
  if (!u) return { error: "Please sign in first." };
  try { return { linkId: await joinFromCard(String(slug).slice(0, 60), { id: u.id, email: u.email }, agreed === true) }; }
  catch (e) { return { error: (e as Error).message }; }
}
