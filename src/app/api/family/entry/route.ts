import { handleError, json, readJson } from "@/lib/http";
import { scoreAdult } from "@/lib/family/adult";
import { computeEntry } from "@/lib/family/entries";
import { ENTRY_KINDS, type EntryKind, type EntryMode } from "@/lib/family/members";
import { getMember, isPaid } from "@/lib/family/server";
import { loadPlanSettings } from "@/lib/plan/settings";
import { currentUser, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";

/** Save a check for a family member. The server works out the results itself. */
export async function POST(req: Request) {
  try {
    if (!supabaseConfigured()) return json({ error: "Saving isn't switched on yet." }, 503);
    const user = await currentUser();
    if (!user) return json({ error: "Please log in again." }, 401);
    const body = await readJson(req, 30_000);
    const kind = ENTRY_KINDS.includes(body.kind as EntryKind) ? (body.kind as EntryKind) : null;
    const mode: EntryMode = body.mode === "together" ? "together" : "proxy";
    const member = typeof body.memberId === "string" ? await getMember(user.id, body.memberId) : null;
    if (!kind || !member) return json({ error: "Something went wrong. Please try again." }, 400);
    const c = computeEntry(kind, body.data, member, mode);
    if (!c) return json({ error: "Some answers are missing. Please check and try again." }, 400);
    // Not paid yet: nothing is saved. The browser shows the pay screen, and the answers go with the payment.
    if (!isPaid(member)) {
      const { familyPrice } = await loadPlanSettings();
      return json({ paywall: true, price: familyPrice, renew: !!member.paid_until }, 402);
    }
    const { data, error } = await supabaseAdmin().from("family_entries")
      .insert({ member_id: member.id, owner_id: user.id, kind, mode, data: c.data, result: c.result }).select("id").single();
    if (error) {
      console.error("[family entry]", error.message);
      return json({ error: "We couldn't save that just now. Please try again later." }, 500);
    }
    // For a check done together, feelings results are shown on screen but never saved.
    const shown = kind === "adult" ? scoreAdult(body.data, member, mode)?.results ?? null : null;
    return json({ id: data.id, result: shown ?? c.result });
  } catch (e) {
    return handleError(e);
  }
}

/** Delete one saved entry. */
export async function DELETE(req: Request) {
  try {
    if (!supabaseConfigured()) return json({ error: "Saving isn't switched on yet." }, 503);
    const user = await currentUser();
    if (!user) return json({ error: "Please log in again." }, 401);
    const body = await readJson(req, 500);
    if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) return json({ error: "Something went wrong." }, 400);
    await supabaseAdmin().from("family_entries").delete().eq("owner_id", user.id).eq("id", body.id);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
