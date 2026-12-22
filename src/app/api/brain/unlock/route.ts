import { NextResponse } from "next/server";
import { clientIp, tooMany } from "@/lib/auth-flow";
import { isGameSlug } from "@/lib/brain/games";
import { startUnlock } from "@/lib/brain/server";
import { isEmail } from "@/lib/http";
import { guestOrUser } from "@/lib/pove-call/guest";
import { supabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Pay to see full results for a game, or for all five (bundle). No account needed: a guest gives an email for the receipt. */
export async function POST(req: Request) {
  if (!supabaseConfigured()) return NextResponse.json({ error: "Payments aren't switched on yet." }, { status: 503 });
  if (tooMany(`brain-unlock:${clientIp(req)}`, 12, 15 * 60_000)) return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { game?: unknown; email?: unknown; bundle?: unknown; back?: unknown } | null;
  if (!isGameSlug(b?.game)) return NextResponse.json({ error: "Unknown game." }, { status: 400 });
  const user = await guestOrUser().catch(() => null);
  if (!user) return NextResponse.json({ url: `/login?next=/${b.game}` });
  const guest = Boolean(user.is_anonymous);
  const email = guest ? (isEmail(b?.email) ? String(b?.email).trim().toLowerCase() : "") : user.email ?? "";
  if (!email) return NextResponse.json({ error: "Please enter your email for the receipt." }, { status: 400 });
  try {
    return NextResponse.json({ url: await startUnlock({ id: user.id, email }, b.game, { bundle: b?.bundle === true, back: b?.back === "/brain" ? "/brain" : undefined }) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
