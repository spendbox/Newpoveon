import { handleError, json, readJson } from "@/lib/http";
import { cleanPrefs } from "@/lib/rules";
import { currentUser, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";

/** Save "your plan, your rules": what they're keeping and their reason. */
export async function POST(req: Request) {
  try {
    if (!supabaseConfigured()) return json({ error: "Saving isn't switched on yet." }, 503);
    const user = await currentUser();
    if (!user) return json({ error: "Please log in again." }, 401);
    const prefs = cleanPrefs(await readJson(req, 2_000));
    if (!prefs) return json({ error: "Something went wrong. Please try again." }, 400);
    const { error } = await supabaseAdmin().from("profiles").update({ prefs, updated_at: new Date().toISOString() }).eq("id", user.id);
    if (error) {
      console.error("[prefs]", error.message);
      return json({ error: "We couldn't save that just now. Please try again later." }, 500);
    }
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
