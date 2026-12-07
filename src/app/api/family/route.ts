import { handleError, json, readJson } from "@/lib/http";
import { cleanMember, consentText, FAMILY_LIMIT, isChild } from "@/lib/family/members";
import { hasActivePlan } from "@/lib/family/server";
import { currentUser, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";

const isId = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s);

async function owner() {
  if (!supabaseConfigured()) return { error: json({ error: "Saving isn't switched on yet." }, 503) };
  const user = await currentUser();
  if (!user) return { error: json({ error: "Please log in again." }, 401) };
  return { user };
}

/** Add someone to "My family". Needs an active plan and the consent box ticked. */
export async function POST(req: Request) {
  try {
    const o = await owner();
    if (o.error) return o.error;
    const body = await readJson(req, 2_000);
    const m = cleanMember(body);
    if (!m) return json({ error: "Please check the name, date of birth and other details." }, 400);
    if (body.consent !== true) return json({ error: "Please tick the box to confirm." }, 400);
    if (!(await hasActivePlan(o.user.id))) return json({ error: "Adding family comes with an active plan." }, 402);
    const sb = supabaseAdmin();
    const { count } = await sb.from("family_members").select("id", { count: "exact", head: true }).eq("owner_id", o.user.id);
    if ((count ?? 0) >= FAMILY_LIMIT) return json({ error: `You can add up to ${FAMILY_LIMIT} people.` }, 400);
    const { data, error } = await sb.from("family_members")
      .insert({ ...m, owner_id: o.user.id, consent: consentText(m.name, isChild(m.dob)), consent_at: new Date().toISOString() })
      .select("id").single();
    if (error) {
      console.error("[family]", error.message);
      return json({ error: "We couldn't save that just now. Please try again later." }, 500);
    }
    return json({ id: data.id });
  } catch (e) {
    return handleError(e);
  }
}

/** Change someone's details (name, date of birth, sex, relation, genotype). */
export async function PATCH(req: Request) {
  try {
    const o = await owner();
    if (o.error) return o.error;
    const body = await readJson(req, 2_000);
    const m = cleanMember(body);
    if (!isId(body.id) || !m) return json({ error: "Please check the details." }, 400);
    const { data, error } = await supabaseAdmin().from("family_members")
      .update({ ...m, updated_at: new Date().toISOString() }).eq("owner_id", o.user.id).eq("id", body.id).select("id");
    if (error || !data?.length) return json({ error: "We couldn't save that just now." }, error ? 500 : 404);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}

/** Remove someone and everything saved for them. */
export async function DELETE(req: Request) {
  try {
    const o = await owner();
    if (o.error) return o.error;
    const body = await readJson(req, 500);
    if (!isId(body.id)) return json({ error: "Something went wrong." }, 400);
    const { error } = await supabaseAdmin().from("family_members").delete().eq("owner_id", o.user.id).eq("id", body.id);
    if (error) return json({ error: "We couldn't remove them just now." }, 500);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
