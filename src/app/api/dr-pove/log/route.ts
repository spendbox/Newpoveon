import { allow } from "@/lib/pove-call/limit";
import { currentCaller, supabaseAdmin } from "@/lib/supabase/server";

/**
 * The phone tells us when Dr. Pove's voice couldn't be played ("blocked" by the phone, or "failed"
 * after every retry), so we can see how often it happens and on which phones. Kept on the call.
 */
export async function POST(req: Request) {
  const u = await currentCaller().catch(() => null);
  if (!u || !allow(`voicelog:${u.id}`, 30, 10 * 60_000)) return new Response(null, { status: 204 });
  const b = await req.json().catch(() => ({}));
  const what = b.what === "blocked" ? "blocked" : "failed";
  const id = typeof b.id === "string" && /^[0-9a-f-]{36}$/i.test(b.id) ? b.id : null;
  const ua = String(b.ua ?? "").slice(0, 160);
  console.error(`[dr-pove voice] ${what} call=${id} ua=${ua}`);
  if (id) {
    const sb = supabaseAdmin();
    const { data } = await sb.from("dr_pove_calls").select("voice_issues").eq("id", id).eq("user_id", u.id).maybeSingle().then((r) => r, () => ({ data: null }));
    if (data) await sb.from("dr_pove_calls").update({ voice_issues: (Number(data.voice_issues) || 0) + 1 }).eq("id", id).eq("user_id", u.id).then(() => null, () => null);
  }
  return new Response(null, { status: 204 });
}
