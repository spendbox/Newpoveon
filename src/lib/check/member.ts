import "server-only";
import { emailConfigured, resultsEmail, sendEmail } from "@/lib/email";
import { lagosDay } from "@/lib/plan/engine";
import type { Results } from "@/lib/scoring/results";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

/**
 * People who have paid and whose plan is still running don't pay again for a new check.
 * To stop someone typing a paying friend's email to get free results, the free unlock only happens
 * once they are logged in as that email (with a password, or a code sent to that inbox).
 */

/** The account and plan end date for an email, if its plan is still active today. */
export async function activePlanFor(email: string): Promise<{ userId: string; paidUntil: string; hasPassword: boolean } | null> {
  const sb = supabaseAdmin();
  const { data: p } = await sb.from("profiles").select("id, has_password").ilike("email", email.trim()).maybeSingle();
  if (!p) return null;
  const { data: plan } = await sb.from("plans").select("status, paid_until").eq("user_id", p.id).maybeSingle();
  if (!plan || plan.status !== "active" || !plan.paid_until || plan.paid_until < lagosDay()) return null;
  return { userId: p.id as string, paidUntil: plan.paid_until as string, hasPassword: Boolean(p.has_password) };
}

/**
 * Unlock a saved check for free if the logged-in person owns its email and their plan is active.
 * Returns true when it's unlocked (or already was). Safe to call more than once.
 */
export async function unlockIfMember(screeningId: string): Promise<boolean> {
  const user = await currentUser().catch(() => null);
  if (!user?.email) return false;
  const sb = supabaseAdmin();
  const { data: s } = await sb.from("screenings").select("id, email, paid, answers, results").eq("id", screeningId).maybeSingle();
  if (!s) return false;
  if (s.paid) return true;
  if ((s.email as string).toLowerCase() !== user.email.toLowerCase()) return false;
  const member = await activePlanFor(user.email);
  if (!member || member.userId !== user.id) return false;

  // Only one caller wins this update, so the email goes once.
  const { data: won } = await sb.from("screenings")
    .update({ paid: true, paid_at: new Date().toISOString(), user_id: user.id })
    .eq("id", s.id).eq("paid", false).select("id");
  if (!won?.length) return true;
  await sb.from("profiles").update({ latest_answers: s.answers, updated_at: new Date().toISOString() }).eq("id", user.id);
  if (emailConfigured()) {
    const m = resultsEmail(s.results as Results);
    await sendEmail(s.email as string, m.subject, m.html, m.text).catch(() => {});
  }
  return true;
}
