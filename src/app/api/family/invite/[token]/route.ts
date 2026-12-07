import { handleError, json, readJson } from "@/lib/http";
import { computeEntry } from "@/lib/family/entries";
import { scoreAdult } from "@/lib/family/adult";
import { hasActivePlan, memberForInvite, spendInvite } from "@/lib/family/server";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";

/**
 * A family member answers their own check from a private link. They see all their results,
 * including wellbeing, mood and worry. Those three are never saved to the family record.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/family/invite/[token]">) {
  try {
    if (!supabaseConfigured()) return json({ error: "Saving isn't switched on yet." }, 503);
    const { token } = await ctx.params;
    const member = await memberForInvite(token);
    if (!member) return json({ error: "This link has expired or was already used. Ask for a new one." }, 404);
    if (!(await hasActivePlan(member.owner_id))) return json({ error: "This link isn't active any more. Ask for a new one." }, 402);
    const body = await readJson(req, 30_000);
    if (body.consent !== true) return json({ error: "Please tick the box to confirm." }, 400);
    const c = computeEntry("adult", body.answers, member, "link");
    const full = scoreAdult(body.answers, member, "link");
    if (!c || !full) return json({ error: "Some answers are missing. Please check and try again." }, 400);
    if (!(await spendInvite(member.id, token))) return json({ error: "This link was already used." }, 409);
    const { error } = await supabaseAdmin().from("family_entries")
      .insert({ member_id: member.id, owner_id: member.owner_id, kind: "adult", mode: "link", data: c.data, result: c.result });
    if (error) {
      console.error("[family invite]", error.message);
      return json({ error: "We couldn't save that just now. Please try again later." }, 500);
    }
    return json({ result: full.results });
  } catch (e) {
    return handleError(e);
  }
}
