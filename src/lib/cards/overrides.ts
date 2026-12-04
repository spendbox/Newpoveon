import "server-only";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { LIBRARY } from "./library";
import type { Card } from "./types";

export type Override = { id: string; title: string | null; body: string | null; why: string | null; hidden: boolean; updated_at?: string };

/** Admin edits, by card id. Empty if SQL 20 hasn't been run yet, so the default cards still show. */
export async function loadOverrides(): Promise<Map<string, Override>> {
  if (!supabaseConfigured()) return new Map();
  const { data, error } = await supabaseAdmin().from("daily_card_overrides").select("id, title, body, why, hidden, updated_at");
  if (error || !data) return new Map();
  return new Map((data as Override[]).map((o) => [o.id, o]));
}

/** A card with the admin's wording in place of the default, where there is any. */
export function withOverride(c: Card, o?: Override): Card {
  return o ? { ...c, title: o.title || c.title, body: o.body || c.body, why: o.why || c.why } : c;
}

/** The cards people see: edited wording applied, hidden cards left out. */
export async function liveLibrary(): Promise<Card[]> {
  const o = await loadOverrides();
  return LIBRARY.filter((c) => !o.get(c.id)?.hidden).map((c) => withOverride(c, o.get(c.id)));
}
