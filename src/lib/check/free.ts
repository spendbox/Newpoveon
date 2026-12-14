import "server-only";
import { emailConfigured, resultsEmail, sendEmail } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { Results } from "@/lib/scoring/results";
import { accountFor } from "./payment";

/**
 * Health check results are free. This unlocks a freshly saved check: it finds or makes the account
 * for the email, links the check to it, and emails the results (at most twice an hour per email, so
 * nobody can use it to fill someone's inbox). No plan is given: the monthly plan is a separate thing.
 */
export async function unlockFree(screening: { id: string; email: string; user_id: string | null; answers: unknown; results: Results }) {
  const sb = supabaseAdmin();
  const account = screening.user_id ? { id: screening.user_id, created: false } : await accountFor(screening.email);
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await sb.from("screenings").select("id", { count: "exact", head: true }).ilike("email", screening.email).gte("created_at", hourAgo);
  await sb.from("screenings").update({ paid: true, paid_at: new Date().toISOString(), user_id: account.id }).eq("id", screening.id);
  await sb.from("profiles").update({ latest_answers: screening.answers, updated_at: new Date().toISOString() }).eq("id", account.id);
  if (emailConfigured() && (count ?? 0) <= 2) {
    const m = resultsEmail(screening.results);
    await sendEmail(screening.email, m.subject, m.html, m.text).catch(() => {});
  }
  return { accountCreated: account.created };
}
