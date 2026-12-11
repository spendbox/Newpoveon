import { handleError, json, readJson } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cleanFacts } from "@/lib/tools/people";
import { ownsPerson, toolUser } from "@/lib/tools/people-server";
import { TOOLS } from "@/lib/tools/registry";

/**
 * What a tool saved for one person, kept in the account so it follows them to any phone.
 * tool "_facts" holds the person's numbers that every tool reuses.
 */
const validTool = (t: unknown): t is string =>
  typeof t === "string" && (t === "_facts" || (/^[a-z][a-z0-9-]{1,39}$/.test(t) && TOOLS.some((x) => t === x.slug || t.startsWith(`${x.slug}-`))));
const validPerson = (p: unknown): p is string => typeof p === "string" && (p === "me" || /^[0-9a-f-]{36}$/i.test(p));

export async function GET(req: Request) {
  const user = await toolUser();
  if (!user) return json({ error: "Not signed in." }, 401);
  const url = new URL(req.url);
  const tool = url.searchParams.get("tool"), person = url.searchParams.get("person");
  if (!validTool(tool) || !validPerson(person)) return json({ error: "Something went wrong." }, 400);
  const { data, error } = await supabaseAdmin().from("tool_data").select("data, updated_at").eq("owner_id", user.id).eq("person_id", person).eq("tool", tool).maybeSingle();
  if (error) return json({ error: "Saving isn't switched on yet." }, 503);
  return json({ data: data?.data ?? null, updatedAt: data?.updated_at ?? null });
}

export async function PUT(req: Request) {
  try {
    const user = await toolUser();
    if (!user) return json({ error: "Not signed in." }, 401);
    const body = await readJson(req, 200_000);
    const { tool, person } = body;
    if (!validTool(tool) || !validPerson(person) || !body.data || typeof body.data !== "object") return json({ error: "Something went wrong." }, 400);
    if (!(await ownsPerson(user.id, person))) return json({ error: "We couldn't find that person." }, 404);
    const sb = supabaseAdmin();
    let data = body.data as Record<string, unknown>;
    if (tool === "_facts") {
      // Facts are added to, never wiped: a tool only sends the numbers it knows.
      const { data: old } = await sb.from("tool_data").select("data").eq("owner_id", user.id).eq("person_id", person).eq("tool", "_facts").maybeSingle();
      data = { ...cleanFacts(old?.data), ...cleanFacts(data), at: new Date().toISOString() };
    }
    const now = new Date().toISOString();
    const { error } = await sb.from("tool_data").upsert({ owner_id: user.id, person_id: person, tool, data, updated_at: now });
    if (error) {
      console.error("[tools/data]", error.message);
      return json({ error: "Saving isn't switched on yet." }, 503);
    }
    return json({ ok: true, updatedAt: now });
  } catch (e) {
    return handleError(e);
  }
}
