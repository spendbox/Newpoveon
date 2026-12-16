"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { saveMemberHealth } from "@/lib/meds/server";

/** Save a family member's health details. The form sends everything as one JSON field. */
export async function saveMemberHealthAction(f: FormData) {
  const member = String(f.get("member") ?? "").slice(0, 40);
  const back = `/account/family/${member}/health`;
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  let err = "";
  try {
    const raw = JSON.parse(String(f.get("data") ?? "{}").slice(0, 8000)) as Record<string, unknown>;
    await saveMemberHealth(user.id, member, {
      allergies: raw.allergies as string[], no_allergies: raw.no_allergies === true,
      conditions: raw.conditions as never, other_conditions: typeof raw.other_conditions === "string" ? raw.other_conditions : "", no_conditions: raw.no_conditions === true,
      medicines: raw.medicines as string[], no_medicines: raw.no_medicines === true,
      pregnant: raw.pregnant as never, breastfeeding: typeof raw.breastfeeding === "boolean" ? raw.breastfeeding : null,
    });
  } catch (e) { err = e instanceof SyntaxError ? "Something went wrong. Please try again." : (e as Error).message; }
  revalidatePath(back);
  redirect(`${back}?${err ? `err=${encodeURIComponent(err)}` : "saved=1"}`);
}
