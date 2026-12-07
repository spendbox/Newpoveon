import { site } from "@/config/site";
import { handleError, json, readJson } from "@/lib/http";
import { isChild } from "@/lib/family/members";
import { createInvite, getMember, hasActivePlan } from "@/lib/family/server";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";

/** Make a private link a grown-up family member can open to answer their own check. */
export async function POST(req: Request) {
  try {
    if (!supabaseConfigured()) return json({ error: "Links aren't switched on yet." }, 503);
    const user = await currentUser();
    if (!user) return json({ error: "Please log in again." }, 401);
    const body = await readJson(req, 500);
    const member = typeof body.memberId === "string" ? await getMember(user.id, body.memberId) : null;
    if (!member || isChild(member.dob)) return json({ error: "Something went wrong." }, 400);
    if (!(await hasActivePlan(user.id))) return json({ error: "Family checks come with an active plan." }, 402);
    const token = await createInvite(user.id, member.id);
    if (!token) return json({ error: "We couldn't make a link just now." }, 500);
    return json({ url: `${site.siteUrl}/f/${token}` });
  } catch (e) {
    return handleError(e);
  }
}
