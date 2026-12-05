import "server-only";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { cleanPrefs, type Prefs } from "./rules";

/** Someone's "your plan, your rules" choices. Null if not set, or if SQL 23 hasn't been run yet. */
export async function loadPrefs(userId: string): Promise<Prefs | null> {
  if (!supabaseConfigured()) return null;
  const { data, error } = await supabaseAdmin().from("profiles").select("prefs").eq("id", userId).maybeSingle();
  if (error || !data?.prefs) return null;
  return cleanPrefs(data.prefs);
}

/** Prefs for many people at once (for the daily card emails). */
export async function loadPrefsFor(ids: string[]): Promise<Map<string, Prefs>> {
  const out = new Map<string, Prefs>();
  if (!ids.length || !supabaseConfigured()) return out;
  const { data, error } = await supabaseAdmin().from("profiles").select("id, prefs").in("id", ids);
  if (error || !data) return out;
  for (const row of data) {
    const p = row.prefs ? cleanPrefs(row.prefs) : null;
    if (p) out.set(row.id, p);
  }
  return out;
}
