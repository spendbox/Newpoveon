"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { saveHealthProfile } from "@/lib/meds/server";

/** Save "My health details". The form sends everything as one JSON field. */
export async function saveHealthAction(f: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/account/health");
  let err = "";
  try {
    const raw = JSON.parse(String(f.get("data") ?? "{}").slice(0, 8000)) as Record<string, unknown>;
    await saveHealthProfile(user.id, {
      allergies: raw.allergies as string[], no_allergies: raw.no_allergies === true,
      conditions: raw.conditions as never, other_conditions: typeof raw.other_conditions === "string" ? raw.other_conditions : "", no_conditions: raw.no_conditions === true,
      medicines: raw.medicines as string[], no_medicines: raw.no_medicines === true,
      pregnant: raw.pregnant as never, breastfeeding: typeof raw.breastfeeding === "boolean" ? raw.breastfeeding : null,
    });
  } catch (e) { err = e instanceof SyntaxError ? "Something went wrong. Please try again." : (e as Error).message; }
  revalidatePath("/account/health");
  redirect(`/account/health?${err ? `err=${encodeURIComponent(err)}` : "saved=1"}`);
}
