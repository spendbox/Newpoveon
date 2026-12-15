"use server";
import { currentUser } from "@/lib/supabase/server";
import { acceptDoctorInvite } from "@/lib/doctors/server";

export async function joinDoctorAction(token: string, agreed: boolean): Promise<{ linkId?: string; error?: string }> {
  const u = await currentUser();
  if (!u) return { error: "Please sign in first." };
  try { return { linkId: await acceptDoctorInvite(String(token).slice(0, 80), { id: u.id, email: u.email }, agreed === true) }; }
  catch (e) { return { error: (e as Error).message }; }
}
