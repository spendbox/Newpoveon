import "server-only";
import { after } from "next/server";
import type { User } from "@supabase/supabase-js";
import { linkCustomer } from "@/lib/partners";
import { currentCaller, supabaseAdmin, supabaseUser } from "@/lib/supabase/server";
import { updateMemory } from "./memory";

/**
 * Talking to Pove without an account. Someone who pays from the home page gets a private guest
 * session (Supabase's anonymous sign-in): a real, separate user with no email. Their minutes, calls,
 * checklist and Pove's notes are kept under it. When they create an account or log in, all of it
 * moves to that account (`adoptGuest`), and the guest is removed. Brain game plays and unlocks move too.
 */
const db = () => supabaseAdmin();

/** The person paying: logged in, a guest already, or a new guest made now. Null if guests are switched off. */
export async function guestOrUser(): Promise<User | null> {
  const u = await currentCaller().catch(() => null);
  if (u) return u;
  const sb = await supabaseUser();
  const { data, error } = await sb.auth.signInAnonymously();
  if (error || !data.user) {
    console.error("[pove guest]", error?.message ?? "no user");
    return null;
  }
  return data.user;
}

/* ---------------------------------------------------------------- Guest becomes a patient with an account */

/** The guest using this browser right now, if any (read before logging in, which replaces the session). */
export async function guestBeforeLogin(): Promise<string | null> {
  const u = await currentCaller().catch(() => null);
  return u?.is_anonymous ? u.id : null;
}

/** Move everything a guest did to their account: minutes, payments, calls, checklist, who they are. */
export async function adoptGuest(guestId: string | null, userId: string) {
  if (!guestId || guestId === userId) return;
  const sb = db();
  // Make sure it really is a guest: never move a real account's things.
  const { data: g } = await sb.auth.admin.getUserById(guestId);
  if (!g.user?.is_anonymous) return;

  for (const table of ["dr_pove_calls", "pove_topups", "pove_tasks", "pove_med_plans", "cycle_periods", "brain_plays", "brain_unlocks"]) {
    const { error } = await sb.from(table).update({ user_id: userId }).eq("user_id", guestId);
    if (error) console.error(`[pove adopt ${table}]`, error.message);
  }
  // The organisation that brought them (Poveon Network): the account keeps its own if it has one.
  const { data: oc } = await sb.from("org_customers").select("partner_id").eq("user_id", guestId).maybeSingle().then((r) => r, () => ({ data: null }));
  if (oc?.partner_id) await linkCustomer(userId, oc.partner_id);
  // Minutes left: added to the account's own.
  const { data: c } = await sb.from("pove_credits").select("seconds").eq("user_id", guestId).maybeSingle();
  if (c?.seconds) {
    const { error } = await sb.rpc("pove_credit_add", { p_user: userId, p_delta: c.seconds });
    if (error) console.error("[pove adopt credit]", error.message);
  }
  // Who they are: filled in where the account doesn't know yet.
  const { data: i } = await sb.from("pove_intake").select("full_name, sex, age, age_at").eq("user_id", guestId).maybeSingle();
  if (i) {
    const { data: mine } = await sb.from("pove_intake").select("full_name, sex, age, age_at").eq("user_id", userId).maybeSingle();
    await sb.from("pove_intake").upsert({
      user_id: userId, full_name: mine?.full_name ?? i.full_name, sex: mine?.sex ?? i.sex,
      age: mine?.age ?? i.age, age_at: mine?.age != null ? mine.age_at : i.age_at, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (i.full_name) await sb.from("profiles").update({ full_name: i.full_name }).eq("id", userId).is("full_name", null);
  }
  // Health details: moved over if the account has none yet.
  const { data: hp } = await sb.from("health_profiles").select("user_id").eq("user_id", userId).maybeSingle().then((r) => r, () => ({ data: null }));
  if (!hp) await sb.from("health_profiles").update({ user_id: userId }).eq("user_id", guestId).then(() => undefined, () => undefined);
  // The guest itself goes (with its notes and empty minutes). Pove rewrites his notes with everything.
  const { error } = await sb.auth.admin.deleteUser(guestId);
  if (error) console.error("[pove adopt delete]", error.message);
  after(() => updateMemory(userId, { fresh: true }).then(() => undefined, () => undefined));
}
